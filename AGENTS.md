# Instructions for coding assistants

Before working on this repository, read `context/ai-workflow-rules.md`. Then read the context files relevant to the task; at minimum, read `context/current-state.md`, `context/project-overview.md`, and `context/progress-tracker.md` for implementation work.

The [project overview](context/project-overview.md) indexes the planning documents in `docs/`. Read the relevant [user stories](docs/user-stories.md) before implementing behavior, and follow the document routing in [AI workflow rules](context/ai-workflow-rules.md). Planning documents and the draft manual are not evidence of implemented features.

Use the context files as an evidence-backed project record:

- Keep intended product scope in `context/project-overview.md`.
- Keep verified runtime and feature behavior in `context/current-state.md`.
- Keep actual technical structure and boundaries in `context/architecture.md`.
- Keep observed coding conventions in `context/code-standards.md`.
- Keep observed UI rules and components in `context/ui-context.md`.
- Keep lasting decisions, reasons, and consequences in `context/decision-log.md`.
- Keep work status in `context/progress-tracker.md`.

Do not copy claims between files when a link to the primary file is sufficient. Do not guess missing project facts; label them `unverified`.

After every implementation task, inspect the final code, run the available tests or verification commands, and update only the context files affected by that task. In particular, record actual behavior in `current-state.md`, completed work in `progress-tracker.md`, and lasting choices in `decision-log.md`. Include those documentation changes in the same task.

In the final response, name the context files updated and report the verification performed, including unavailable checks. Preserve one primary home per fact and use relative Markdown links to reference it elsewhere.

Show the current implementation slice at the bottom of the UI as `Slice 0.0.0` through `Slice 0.0.100`; increment it when a later implementation slice is completed.
