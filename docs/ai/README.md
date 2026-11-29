# AI Workflow

How AI was used on this assessment, and where the human decisions are.

## Tools
- **Claude** (chat assistant with file and browser access): reading the brief, drafting documents, drawing wireframes, and later writing code and tests.

## How the work was split
| AI did | I did |
|--------|-------|
| Drafted documents, wireframes and code from my prompts | Set the scope and made every product decision |
| Proposed options with trade-offs when a decision was open | Picked the option, or rejected all of them |
| Wrote files into the working folder | Reviewed every change, staged it, wrote or approved the commit message, committed and pushed |
| Checked its own output (rendering wireframes, re-reading flows for gaps) | Asked for re-checks before locking a step ("check the flow once again, we can't change this later") |

## Rules I followed
1. **Design before code.** Each step (requirements → UI design → UI library → data model → API contract → architecture) gets its own branch and pull request, and is agreed before the next one starts.
2. **I commit, not the AI.** The AI writes files; I review the diff and make every commit myself, so each one in the history has been read by me.
3. **Small, meaningful commits.** One idea per commit; tests committed before the code that makes them pass.
4. **AI suggestions are proposals.** When the AI widened scope or changed an agreed document, I reverted it (see the prompt logs for examples).
5. **Reviewed public examples to calibrate scope.** All decisions and wording here are my own.

## Prompt logs
Selected prompts per step, in the same order as the Git history. Each entry records the prompt, what the AI produced, and what I decided.

- [01 – Requirements](prompts/01-requirements.md)
- [02 – UI design](prompts/02-ui-design.md)
- [03 – UI library](prompts/03-ui-library.md)
- [04 – Data model](prompts/04-data-model.md)
- [05 – API contract](prompts/05-api-contract.md)
- [06 – Architecture](prompts/06-architecture.md)
- [07 – Scaffold](prompts/07-scaffold.md)
