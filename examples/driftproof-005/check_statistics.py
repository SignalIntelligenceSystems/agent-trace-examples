import json
from pathlib import Path
import statistics as st
import sys
from collections import Counter, defaultdict

def check(ok, label):
    if not ok:
        raise ValueError(label)

def close(x,y,tol=0.00000051):
    check(abs(x-y)<=tol, (x,y))

def separated(x,y):
    return abs(x[0]-y[0]) > x[1]+y[1]+1e-10

def price(u,rate):
    return (u["input_tokens"]*rate["input_per_mtok"] +
            u["output_tokens"]*rate["output_per_mtok"])/1e6

def main(root):
    paths=sorted((root/"receipts"/"report-005").rglob("*.json"))
    check(len(paths)==30,"expected 30 files")
    arms=("with_skill","baseline")
    rows,case_rows=[],[]
    suites=defaultdict(set)
    totals=Counter()
    for path in paths:
        r=json.loads(path.read_bytes())
        run,sk,res=r["run"],r["skill"],r["results"]
        model,skill=run["model_id"],sk["name"]
        meta=dict(model=model,surface=run["surface"],skill=skill,size=sk["tokens"])
        rates=run["pricing_snapshot"]["models"]
        cases=res["cases"]
        pairs=defaultdict(dict)
        check(len(cases)==14 and r["suite"]["case_count"]==7, path)
        for c in cases:
            check(len(c["samples"])==5 and c["mode"] in arms, c["id"])
            mu,sd=st.mean(c["samples"]),st.stdev(c["samples"])
            close(mu,c["mean"])
            close(sd,c["stddev"])
            u,j=c["usage"],c["judge_usage"]
            cost=price(u,rates[model])
            totals["gen"]+=cost
            totals["judge"]+=price(j,rates[c["judge"]["model_id"]])
            for role,usage in (("gen",u),("judge",j)):
                for key in ("input_tokens","output_tokens","cached_tokens","wall_ms"):
                    totals[role+"_"+key]+=usage[key]
            pairs[c["id"]][c["mode"]]=(mu,sd,u["input_tokens"],cost)
        check(len(pairs)==7 and all(set(v)==set(arms) for v in pairs.values()),path)
        suites[skill].add((r["suite"]["suite_hash"],sk["content_hash"],tuple(sorted(pairs))))
        agg=[]
        for arm in arms:
            values=[v[arm] for v in pairs.values()]
            means=[x[0] for x in values]
            mu,sd=st.mean(means),st.stdev(means)
            close(mu,res["aggregates"][arm]["mean_score"])
            close(sd,res["aggregates"][arm]["stddev"])
            inp,cost=st.mean(x[2] for x in values),st.mean(x[3] for x in values)
            close(inp,r["economics"][arm]["mean_input_tokens"],.00501)
            close(cost,r["economics"][arm]["mean_cost_usd_per_call"])
            agg.append((mu,sd,inp,cost))
        up=down=0
        for key,v in pairs.items():
            a,b=(v[m] for m in arms)
            delta=a[0]-b[0]
            if separated(a,b) and abs(delta)>=.05-1e-10:
                up+=int(delta>0)
                down+=int(delta<0)
            case_rows.append(dict(**meta,task=key,di=a[2]-b[2],dc=a[3]-b[3]))
        a,b=agg
        delta,di,dc=(a[i]-b[i] for i in (0,2,3))
        close(delta,r["comparison"]["delta"],1.1e-6)
        close(dc*1000,r["economics"]["skill_incremental_cost_usd_per_1k_calls"],.00101)
        rows.append(dict(**meta,di=di,dc=dc,delta=delta,up=up,down=down,sep=separated(a,b)))
    check(len(suites)==10 and all(len(s)==1 for s in suites.values()),"skill/suite drift")
    check(len(set((q["skill"],q["model"]) for q in rows))==30 and
          len(set(q["model"] for q in rows))==3,"grid")
    print("30 cells, 210 matched cases, 420 generation records, 2100 scores")
    print('All receipt summaries and costs checked.')

if __name__ == '__main__':
    main(Path(sys.argv[1]))
