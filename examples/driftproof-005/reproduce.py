"""SIS H v0.11. Python 3.10+ standard library, offline. See README.md."""
import argparse, csv, hashlib, json, subprocess
from collections import defaultdict
from decimal import Decimal as D, ROUND_HALF_UP
from fractions import Fraction as F
from pathlib import Path

PIN="3514a49ac711eaee3dd2e7961622c0b700b9186e"
HERE=Path(__file__).resolve().parent
def check(ok, item):
    if not ok:
        raise ValueError(str(item))

def write(dest, rows):
    with dest.open("w",encoding="utf-8",newline="") as f:
        w=csv.DictWriter(f, fieldnames=list(rows[0]),lineterminator="\n")
        w.writeheader()
        w.writerows(rows)

def extract(repo):
    def git(*args):
        return subprocess.check_output(["git","-C",str(repo),*args])
    check(git("rev-parse","HEAD").decode().strip()==PIN,"Use the pinned checkout")
    files=git("ls-tree","-r","--name-only",PIN,"receipts/report-005").decode().splitlines()
    files=sorted(p for p in files if p.endswith(".json"))
    check(len(files)==30,"expected 30 receipts")
    data=[]
    for p in files:
        raw=git("show",PIN+":"+p)
        r=json.loads(raw)
        model=r["run"]["model_id"]
        rates=r["run"]["pricing_snapshot"]["models"][model]
        cases=defaultdict(dict)
        for c in r["results"]["cases"]:
            check(c["mode"] not in cases[c["id"]],"duplicate case arm")
            cases[c["id"]][c["mode"]]=c["usage"]
        check(len(cases)==r["suite"]["case_count"]==7,p)
        for task,arms in sorted(cases.items()):
            check(set(arms)=={"with_skill","baseline"},task)
            def change(field):
                return arms["with_skill"][field]-arms["baseline"][field]
            data.append(dict(skill=r["skill"]["name"],model=model,task=task,
                input_delta=change("input_tokens"),output_delta=change("output_tokens"),
                input_rate=rates["input_per_mtok"],output_rate=rates["output_per_mtok"],
                receipt_usd_1k=r["economics"]["skill_incremental_cost_usd_per_1k_calls"],
                receipt_file_sha256=hashlib.sha256(raw).hexdigest()))
    return data

def fmt(x,n=6):
    return str((D(x.numerator)/x.denominator).quantize(D(1).scaleb(-n),rounding=ROUND_HALF_UP))

def calculate(data,out):
    groups=defaultdict(dict)
    saved={}
    for r in data:
        k=r["skill"],r["model"]
        t=r["task"]
        check(t not in groups[k],(k,t))
        groups[k][t]=(int(r["input_delta"])*F(str(r["input_rate"]))+
                      int(r["output_delta"])*F(str(r["output_rate"])))/1000
        amount=F(str(r["receipt_usd_1k"]))
        check(saved.setdefault(k,amount)==amount,k)
    check(len(groups)==30 and len({k[0] for k in groups})==10
          and len({k[1] for k in groups})==3,"grid")
    summary,detail=[],[]
    for k,values in sorted(groups.items()):
        n=len(values)
        check(n==7,k)
        full=sum(values.values())/n
        check(abs(full-saved[k])<=F("0.00101"),k)
        loo={t:(n*full-x)/(n-1) for t,x in values.items()}
        check(sum(loo.values())/n==full,"jackknife identity")
        flips=[]
        for t,x in sorted(loo.items()):
            check(x==sum(d for j,d in values.items() if j!=t)/(n-1),t)
            flip=x*full<0
            if flip:
                flips.append(t)
            detail.append(dict(skill=k[0],model=k[1],omitted_task=t,retained_pairs=n-1,
                omitted_pair_usd_1k=fmt(values[t]),full_usd_1k=fmt(full),
                reduced_usd_1k=fmt(x),reversal="yes" if flip else "no"))
        summary.append(dict(skill=k[0],model=k[1],pairs=n,receipt_usd_1k=fmt(saved[k]),
            full_usd_1k=fmt(full),min_usd_1k=fmt(min(loo.values())),max_usd_1k=fmt(max(loo.values())),
            reversal_count=len(flips),reversal_tasks=" | ".join(flips)))
    print("cells",len(summary),"with reversals",sum(bool(r["reversal_count"]) for r in summary),
          "omissions",len(detail),"reversals",sum(r["reversal"]=="yes" for r in detail))
    write(out/"sensitivity.csv",summary)
    write(out/"omissions.csv",detail)

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--repo",type=Path,help="Local Git checkout of Driftproof v0.32.0")
    p.add_argument("--out",type=Path,default=Path("rebuilt"))
    args=p.parse_args()
    args.out.mkdir(exist_ok=True,parents=True)
    if args.repo:
        rows=extract(args.repo)
        write(args.out/"paired-deltas.csv",rows)
    else:
        with (HERE/"paired-deltas.csv").open(encoding="utf-8",newline="") as f:
            rows=list(csv.DictReader(f))
    calculate(rows,args.out)
    for result in ("sensitivity.csv","omissions.csv","paired-deltas.csv"):
        if (HERE/result).exists() and (args.out/result).exists():
            check((HERE/result).read_bytes()==(args.out/result).read_bytes(),result+" differs")
            print("Byte match",result)
