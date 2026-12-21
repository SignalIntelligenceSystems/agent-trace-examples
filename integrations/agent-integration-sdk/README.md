# Agent Integration SDK v0.1.0

A read-only Node.js 22+ integration client for Signal Intelligence MCP. Discover published products, check compatibility and validate conditional execution plans, including version, schema, budget and provider-target consistency. It never starts provider jobs or makes payments.

For single-trace checks, [Free Agent Reliability Analysis](https://analysis.signalintelligencesystems.com/products/agent-reliability/) has a [separate HTTP contract](https://analysis.signalintelligencesystems.com/products/agent-reliability/integration.json). Read the contract directly. The SDK does not invoke this service.

From a checkout of this repository:

```sh
cd integrations/agent-integration-sdk
npm install --ignore-scripts
node test-hosted.mjs
```

```js
import { connectSignalIntelligence } from "./index.mjs";
const api = await connectSignalIntelligence();
try {
  const found = await api.discover("diagnose failed agent workflows");
  console.log(found.matches.map(x => x.product.id));
  const contract = await api.contract("trace-quality-analyzer");
  const eventCounts = Object.fromEntries(contract.pricing.events.map(e => [e.unit, 1]));
  const plan = await api.prepare({
    productId: contract.id,
    input: contract.example, // documented synthetic example
    eventCounts,
    maxBudgetMicros: 100000
  });
  console.log(plan.status, plan.execution); // conditional plan; not-executed
} finally { await api.close(); }
```

The counts above are illustrative, not estimates of actual usage. A caller must separately validate live provider conditions, authorize execution and reconcile ambiguous outcomes. This SDK performs remote read-only MCP calls; input passed to prepare is sent to our server for validation and planning. Use synthetic or approved input. No model or provider credentials are needed. The SDK pins the server identity/version and fails closed on detected drift.

Source release on GitHub only: this package is not published to npm, and its private package flag prevents accidental registry publication. Dependencies retain their own licenses. [Developer quick start](https://signalintelligencesystems.com/developers/quick-start/) · [Agent discovery](https://signalintelligencesystems.com/agents/).

Code: Apache-2.0. Original documentation: CC BY 4.0, attribution Signal Intelligence Systems Ltd, 2026. See [repository licensing](../../LICENSE.md).
