# Copyright 2026 Signal Intelligence Systems Ltd.
# SPDX-License-Identifier: Apache-2.0
"""Local two-call experiment with a fresh SQLite ledger for each run."""
import asyncio
from contextlib import closing
import json
from pathlib import Path
import sqlite3
import tempfile


async def pydantic_run(record):
    from pydantic_ai import Agent
    from pydantic_ai.messages import ModelResponse, TextPart, ToolCallPart
    from pydantic_ai.models.function import FunctionModel

    replies = iter([ToolCallPart("record", {}, tool_call_id=f"call_{i}") for i in range(2)]
                   + [TextPart("done")])

    def respond(messages, info):
        return ModelResponse(parts=[next(replies)])

    agent = Agent(FunctionModel(respond))
    agent.tool_plain(record)
    return (await agent.run("Record the same operation twice.")).output


async def openai_run(record):
    from agents import Agent, Model, ModelResponse, RunConfig, Runner, function_tool
    from agents.usage import Usage
    from openai.types.responses import (
        ResponseFunctionToolCall, ResponseOutputMessage, ResponseOutputText,
    )

    class Script(Model):
        def __init__(self):
            calls = [ResponseFunctionToolCall(type="function_call", call_id=f"call_{i}",
                                              name="record", arguments="{}") for i in range(2)]
            self.items = iter(calls + [ResponseOutputMessage(
                id="msg_end", role="assistant", status="completed", type="message",
                content=[ResponseOutputText(type="output_text", text="done", annotations=[])])])

        async def get_response(self, *args, **kwargs):
            return ModelResponse(output=[next(self.items)], usage=Usage(), response_id=None)

        async def stream_response(self, *args, **kwargs):
            raise NotImplementedError("Non-streaming experiment")
            yield

    agent = Agent(name="probe", model=Script(), tools=[function_tool(record, failure_error_function=None)])
    result = await Runner.run(agent, "Record the same operation twice.",
                              run_config=RunConfig(tracing_disabled=True), max_turns=3)
    return result.final_output


RUNNERS = {"pydantic-ai": pydantic_run, "openai-agents": openai_run}
EXPECTED = {"omitted": 0, "deduplicated": 1, "append": 2}


async def probe(framework, mode):
    """Run one isolated scenario. The authored mode stays outside the analyzer input."""
    expected = EXPECTED[mode]
    runner = RUNNERS[framework]
    events = [{"id": "run", "kind": "invoke_agent", "actor": framework, "parents": []}]
    with tempfile.TemporaryDirectory() as directory:
        path = Path(directory) / "ledger.db"
        with closing(sqlite3.connect(path)) as db:
            db.execute("CREATE TABLE ledger (operation TEXT)")
            if mode == "deduplicated":
                db.execute("CREATE UNIQUE INDEX once_per_op ON ledger(operation)")

        def record() -> str:
            """Record operation op-1 and acknowledge it."""
            if mode != "omitted":
                with closing(sqlite3.connect(path)) as db, db:
                    db.execute("INSERT OR IGNORE INTO ledger VALUES (?)", ("op-1",))
            events.append({"id": f"tool-{len(events)}", "kind": "acknowledged",
                           "actor": "record", "operation": "op-1", "parents": ["run"]})
            return "ack"

        result = await runner(record)
        with closing(sqlite3.connect(path)) as reader:
            rows = reader.execute("SELECT COUNT(*) FROM ledger WHERE operation='op-1'").fetchone()[0]
    if len(events) != 3 or result != "done" or rows != expected:
        raise RuntimeError(f"Unexpected execution for {framework}/{mode}: {len(events)-1} calls, {rows} rows")
    return {"analyzerInput": {"schemaVersion": "1.0", "format": "native", "profile": "structural",
                              "observations": [{"events": events}]},
            "readbackRows": rows, "exactlyOne": "supported" if rows == 1 else "contradicted"}


async def experiment():
    report = {}
    for framework in RUNNERS:
        cases = {mode: await probe(framework, mode) for mode in EXPECTED}
        if len({json.dumps(case["analyzerInput"], sort_keys=True) for case in cases.values()}) != 1:
            raise RuntimeError("The observations reveal the intervention")
        report[framework] = cases
    return report


def main():
    print(json.dumps(asyncio.run(experiment()), indent=2))


if __name__ == "__main__":
    main()
