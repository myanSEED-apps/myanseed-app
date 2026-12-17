# Existing-MVP PRD

The deliverable is [MVP-PRD-Template.html](../MVP-PRD-Template.html), an editable, self-contained copy of the supplied blank template. Open it in a browser; use **Save HTML** to retain edits or **Print / PDF** to export. Project citations require keeping the document alongside this repository.

It covers eight modules: accounts, programs/assignments, registration/enrollment, attendance, resources, assessments/feedback, completion/reporting, and offline operation. Each has a goal, six short tasks, responsible users, **Assumed** past tools, system tools, expected task outputs, and staged swimlanes with actions, decisions, Yes/No paths, handoffs and recovery steps. Screen, navigation, data, permission and integration summaries follow.

## Reading boundaries

- **Code** means the inspected implementation supports the claim; it is not live acceptance.
- **Tested** is limited to the named automated check.
- **Planned** identifies intended requirements or proposed release gates.
- **Unverified** identifies behavior not demonstrated in this review.
- **Assumed** marks inferred historical tools; no interviews establish actual past tools.

The HTML is the primary PRD. [Evidence and verification](mvp-prd-evidence.md) owns audit provenance, source conflicts and check results. [User stories](user-stories.md) remains the primary home for previously agreed business rules. This PRD does not silently replace those rules with current code behavior.

No critical missing answer prevents documenting this snapshot. Before implementation or pilot release, the owner must resolve the admission/acceptance and permission-policy differences identified in the PRD; the deployment operator must establish the pilot environment and recovery procedure. No feature changes, deployment or policy approvals are implied by this document.
