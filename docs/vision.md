# myanSEED vision

Status: agreed product direction; not implemented. Prepared 2026-11-25 from the user's planning answers. See [verified current state](../context/current-state.md).

## Purpose

Give myanSEED a small, understandable training operations app that replaces scattered coordination with one shared place for applications, schedules, attendance, learning materials, assessments, and feedback.

## People and value

| Audience | Intended value |
| --- | --- |
| Visitor | Discover available training before creating an account. |
| Admin / training coordinator | Coordinate a complete training cycle and maintain reliable records. |
| Trainer | Find assigned teaching sessions, supply learning materials, and read relevant feedback. |
| Trainee | Apply for training, accept an offered place, participate, and see personal results. |

The organization chart provides organizational background, not a requirement to build every department into the app. The first version serves the training function.

## Product principles

- Make routine actions easy to find and finish on a phone.
- Give each role only the actions and records it needs.
- Show clear text for pending actions, closed submissions, and errors.
- Prefer a small number of useful screens over decorative dashboards.
- Treat a successful end-to-end training cycle as the milestone, not the number of features.

## Success definition

A coordinator can publish training, handle applications, arrange sessions, record participation, and finalize results. Trainers can supply materials. Trainees can complete their part of the cycle using their phones. Authorization must work at the backend as well as in the interface.

Specific acceptance criteria live in [User stories](user-stories.md). Delivery sequencing lives in [Roadmap](roadmap.md).

## Boundaries

The MVP does not cover other organizational departments, payments, certificates, chat, push notifications, a question bank, or a full learning-management platform. These are proposed scope exclusions from planning, not promises of later delivery.

The operating environment and proposed stack are owned by [Architecture](../context/architecture.md). Visual requirements are owned by [UI context](../context/ui-context.md).
