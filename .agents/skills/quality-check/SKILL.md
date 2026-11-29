---
name: quality-check
description: Evaluate the actual generated image with the independent versioned Design Evals layer; record evidence and actionable corrections.
---
# Quality check skill
Use [evals/README.md](../../../evals/README.md) for the evaluation workflow and `evals/rubrics/` for the canonical conditional rubric. Evaluate the actual output against its frozen case, not just the prompt. Prompt transport is recorded separately. Use CLI review-template / measure / add-review / feedback, or create the same machine-readable records directly. Every generation attempt must be recorded; no unknown grade becomes PASS. Distinguish AI grading, explicit human decisions and code measurement. Do not overwrite old results or accepted assets. Do not invoke paid generation/judging without explicit approval.
