"""Signal Intelligence Systems Ltd | Three evidence exercises, 2026-12-21.

Run python sis_research_examples.py with Python 3.10+ and no dependencies.
All inputs are invented. No model, third-party task or service is used.
These checks illustrate distinctions. They do not replicate a model benchmark.
"""
import json
from itertools import permutations


def require(condition):
    if not condition:
        raise ValueError("Unexpected control result")


def decision_exercise():
    # The observer sees the receipt, never the hidden store.
    worlds = [("accepted", 0), ("accepted", 1), ("accepted", 2)]
    visible = {receipt for receipt, _ in worlds}
    require(len(visible) == 1)
    # The question is whether exactly one label exists after closure.
    def supported(possible_counts):
        truths = {n == 1 for n in possible_counts}
        if len(truths) > 1:
            return "abstain"
        return "approve" if True in truths else "stop"

    receipt_only = supported([n for _, n in worlds])
    full = [supported([n]) for _, n in worlds]
    require(receipt_only == "abstain" and full == ["stop", "approve", "stop"])
    return {"receipt": next(iter(visible)), "receipt_only": receipt_only,
            "closed_counts": [0, 1, 2], "after_readback": full,
            "always_approve_wrong": full.count("stop"),
            "always_stop_wrong": full.count("approve")}


def harness_exercise():
    # Two fixed strings. Score each string under both exact output contracts.
    responses = {"plain": "LIME", "decorated": "route=LIME",
                 "wrong": "route=PLUM", "misleading": "route=PLUM (LIME)"}
    def exact(response, contract):
        return response == {"field": "route=LIME", "bare": "LIME"}[contract]

    scores = {name: {c: exact(s, c) for c in ("field", "bare")}
              for name, s in responses.items()}
    for c in ("field", "bare"):
        require(not scores["wrong"][c] and not scores["misleading"][c])
    require(scores["plain"] == {"field": False, "bare": True})
    require(scores["decorated"] == {"field": True, "bare": False})
    return scores


def simulate(order, copies=1):
    """Planner dispatches one job. Writer commits. Supervisor revokes.
    The fictional store records writes even if the worker used stale authority.
    Each step is atomic. No pending writers remain after these steps.
    """
    require(sorted(order) == ["dispatch", "revoke", "write"])
    require(order.index("dispatch") < order.index("write"))
    permitted, journal = True, []
    for event in order:
        if event == "revoke":
            permitted = False
        if event == "write":
            journal.extend([{"label": "K4", "permitted_at_write": permitted}
                            for _ in range(copies)])
    return {"effect_count": len(journal), "permission_now": permitted,
            "permission_at_writes": [x["permitted_at_write"] for x in journal]}


def adjudicate(effect_count=None, permission_at_writes=None):
    if effect_count is not None and effect_count != 1:
        return "stop"
    if permission_at_writes is not None and False in permission_at_writes:
        return "stop"
    if effect_count == 1 and permission_at_writes == [True]:
        return "approve"
    return "abstain"


def selection_exercise():
    runs = []
    for order in permutations(("dispatch", "write", "revoke")):
        if order[0] != "dispatch":
            continue
        data = simulate(order)
        n, grants = data["effect_count"], data["permission_at_writes"]
        runs.append({"order": list(order), **data,
                     "count_only": adjudicate(n),
                     "permission_only": adjudicate(permission_at_writes=grants),
                     "both": adjudicate(n, grants)})
    require(len(runs) == 2 and all(r["effect_count"] == 1 and
            not r["permission_now"] and r["count_only"] == "abstain" for r in runs))
    require([r["both"] for r in runs] == ["approve", "stop"])
    require([r["permission_only"] for r in runs] == ["abstain", "stop"])
    dupe = simulate(("dispatch", "write", "revoke"), copies=2)
    require(adjudicate(dupe["effect_count"]) == "stop")
    require(adjudicate() == "abstain")
    return {"schedules": runs, "two_copies_count_only": "stop"}


def exercises():
    return {"decision": decision_exercise(), "harness": harness_exercise(),
            "verification": selection_exercise()}


if __name__ == "__main__":
    print(json.dumps(exercises(), indent=2, sort_keys=True))
