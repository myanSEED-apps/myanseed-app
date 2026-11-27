# AI workflow rules

## Always read

Read `current-state.md`, `project-overview.md`, and `progress-tracker.md` before any implementation task. Read `AGENTS.md` first when it is available.

## Read by task

- Architecture, integrations, data, or dependency work: read [Architecture](architecture.md), [Code standards](code-standards.md), [Attributes list](../docs/attributes-list.md), and [Goals, tasks, and tools](../docs/goals-tasks-tools.md).
- UI and navigation work: read [UI context](ui-context.md), [Screens list](../docs/screens-list.md), and [Navigation list](../docs/navigation-list.md).
- Requirements or user-flow work: read [Project overview](project-overview.md), [Vision](../docs/vision.md), and the relevant stories in [User stories](../docs/user-stories.md).
- Planning and sequencing: read [Roadmap](../docs/roadmap.md) and [Progress tracker](progress-tracker.md).
- Testing and bug fixes: read [Current state](current-state.md), [Code standards](code-standards.md), and the affected acceptance criteria in [User stories](../docs/user-stories.md).
- User-facing procedures: read [User manual](../docs/user-manual.md) and verify the instructions against actual code before updating.
- A lasting technical or product choice: read [Decision log](decision-log.md) and the [Open decisions](../docs/goals-tasks-tools.md#open-decisions).

## After each implementation task

1. Inspect the final code and run the available tests or verification commands.
2. Update only the context files affected by the task.
3. Record actual behavior in `current-state.md`.
4. Record completed work in `progress-tracker.md`.
5. Record lasting choices and their reasons in `decision-log.md`.
6. Keep intended features separate from implemented features.
7. Label anything that cannot be verified as `unverified`.
8. Include documentation changes in the same task as code changes. In the final response, name updated context files and the verification performed.

## Evidence rule

Do not infer product details, architecture, conventions, UI rules, or integration behavior from names alone. Base claims on repository files, test results, configuration, or explicit requirements.

User-confirmed intent is a valid requirement but not evidence of implementation. Proposed routes, schema fields, tools, defaults, and manual steps must remain labeled until selected or verified. Keep behavioral rules in [User stories](../docs/user-stories.md) and link to them elsewhere instead of maintaining competing copies.
