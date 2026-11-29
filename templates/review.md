# Review capture helper (not a second rubric or record)
Canonical rubric, applicability, criteria and result schema: [evals/README.md](../evals/README.md).
Generate an editable JSON review for the selected trial:
```sh
node evals/cli.mjs review-template TRIAL_ID REVIEW_ID human DESIGNER_ID v1
# AI: use ai and append the actual judge model identifier
node evals/cli.mjs add-review /path/to/completed-review.json
node evals/cli.mjs feedback TRIAL_ID
```
Record evidence, exact failure and correction against the applicable criteria, and explicit human decision if available. Do not save a competing Markdown QA table. If no repo access, return the JSON to the operator for import. The initial historical Markdown records remain unchanged.
