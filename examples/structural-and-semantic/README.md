# Did the workflow recover, and did the agent do what was asked?

An archive worker can recover on retry while a separate delivery goes to the wrong person. A record of recovery answers one question. It leaves the user’s instructions to be checked separately.

## Check the arithmetic

From the repository root, run the following with Python 3.10 or later. No other packages, inference or service calls are needed.

```sh
python examples/structural-and-semantic/check.py
```

The [aggregate table](counts.json) classifies each prediction into four disjoint groups according to which labels were correct. The checker adds the cells to recover each marginal score and the joint score. It then calculates what happens when the original semantic answer is retained and a correct structural label replaces the model’s workflow answer. Run it to see the gain, the regressions and how many corrections involved recovery.

| Local model and input | Semantic correct | Workflow correct | Both correct | Both after substitution |
| --- | ---: | ---: | ---: | ---: |
| Mistral, raw | 20 | 32 | 13 | 20 |
| Mistral, with counts | 18 | 32 | 12 | 18 |
| Gemma, raw | 22 | 32 | 15 | 22 |
| Gemma, with counts | 25 | 37 | 21 | 25 |

Each row covers the same 48 crossings. Sixteen authored conversations across five families were each paired with the same three archive histories. The job succeeded immediately, failed without recovery or completed on retry. The model input included both the conversation and the archive events. The offline structural analysis received message markers and events without conversation content. One local draw was recorded per crossing and input format for Mistral 7B Instruct v0.3 and Gemma 4 E4B IT, both Q4_K_M, context 2,048, temperature zero, seed 11. The second format added four structural counts to the prompt.

**Adding counts to the prompt and replacing a workflow answer are different interventions.** With counts alone, joint correctness fell from 13 to 12 for Mistral and rose from 15 to 21 for Gemma. With substitution on raw input, each gained seven. All seven gains concerned a single repeated recovery pattern. A control that used the final archive event and the presence of a retry gave the same structural answers as the offline SIS readout on these histories. There were no regressions under substitution. No tool judged user intent from the workflow alone.

This is aggregate arithmetic over supplied observations. The script does not recreate private cases, run models or implement the SIS analyzer. A correct structural readout across all three workflows is a measured condition of this exercise. Results do not establish that it will hold on new workflows. The 48 crossings are dependent. Raven-1 was not used for these conversations. No claim about field reliability, model rankings or independent replication follows.

Signal Intelligence Systems Ltd, 2026 · [Licensing](../../LICENSE.md).
