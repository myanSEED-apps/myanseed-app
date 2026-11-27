# User manual — planned app

Status: draft instructions for the intended product, not a guide to a working installation. No app, server command, address, or credentials exist in this repository yet. Steps and labels must be checked against the final UI before this becomes an operational manual. See [Current state](../context/current-state.md).

Business rules are defined in [User stories](user-stories.md). Screen names below refer to [Screens list](screens-list.md).

## Access and sign-in

1. Connect your device to the office Wi-Fi used by the training computer.
2. Open the address supplied by the coordinator. The actual address is not configured yet.
3. Browse programs, or choose Sign in to use your account.
4. If you forget your password, contact the coordinator. The reset handoff procedure is still to be defined.

The office computer and its services must be available for the app to respond. A person using both trainer and trainee accounts signs out before switching accounts.

## Visitor and trainee

### Register and apply

1. Open Programs and read the training details.
2. Create a trainee account, then complete your profile.
3. Open the desired program and choose its application action.
4. Review reused profile details, enter your reason for joining, and submit.
5. Check My training for your application's status.

You can withdraw a pending application. If rejected, read the reason, edit the application, and resubmit while applications are open. See US-03 through US-06 for the detailed rules.

### Accept a place

1. Open the approved offer in My training.
2. Confirm acceptance to become enrolled.
3. Open your program to see its schedule and materials.

Contact the coordinator if you need to cancel enrollment. Approval and confirmed enrollment are different states; see US-07 and US-08.

### Attend a session

1. Find the session in My schedule and check its time, location, and cancellation status.
2. When the coordinator opens check-in, scan the currently displayed QR.
3. Sign in as the enrolled trainee if prompted.
4. Check the confirmation before leaving the check-in screen.
5. If the QR expired, scan the current display again. If you cannot check in, ask the coordinator to record attendance manually.

The precise scan interaction will be verified on supported phones during implementation. Attendance eligibility and correction rules are in US-10 and US-11.

### Read materials

Open the enrolled program's Materials section and choose a file to download/open. Your device may need an application capable of viewing that file type. File availability follows US-13.

### Answer tests and evaluations

1. Open My assessments and select an open form.
2. Answer its questions.
3. Review everything before the final submission action; submitted answers cannot be edited.
4. Return later to see your total score once the coordinator finalizes the result.

See US-14 through US-16. Evaluation forms with only qualitative questions need a final display decision before implementation.

### Give feedback

Open the feedback action on a program or session, enter your responses, and submit. Your identity is included. Eligibility and readers are defined by US-17: program feedback does not require attendance, while session feedback does.

## Trainer

### Prepare for teaching

Sign in with the account supplied by the coordinator. Open Schedule for assigned sessions and relevant rosters. Contact the coordinator about schedule or attendance corrections.

### Upload materials

1. Open an assigned program.
2. Open Materials and choose Upload.
3. Select a supported file within the limit defined in US-13.
4. Confirm the upload completed and check the resulting file entry.

Uploads become available to enrolled trainees immediately. Material replacement/deletion controls are not yet specified.

### Read feedback

Open Feedback and select the relevant training. Only feedback within your authorized teaching assignments should appear. Trainers do not create, review, or finalize trainee tests/evaluations.

## Admin / coordinator

### Manage people

Open People to create trainer accounts, reset passwords, or deactivate accounts. Preserve existing records when disabling access. The initial admin account must be provisioned during setup; there is no public admin signup flow.

### Prepare a program

1. Open Programs and create a program.
2. Complete its details, application dates, and optional capacity.
3. Publish when ready for visitors to browse.
4. Create its sessions and assign trainer(s).
5. Review schedule-conflict warnings and correct or intentionally accept them.

### Process applications

Open Applications for the program. Review current profile details, reason for joining, and any previous submissions. Approve if a seat is available, or reject with a reason. Monitor approved offers awaiting trainee acceptance. Handle enrollment cancellation directly when requested.

### Run attendance

1. Open the session's Attendance screen.
2. Open check-in and display the refreshing QR where participants can scan it.
3. Monitor attendance and help users who cannot scan.
4. Close check-in when ready; missing attendance becomes absent according to US-11.
5. For manual additions or corrections, enter the required reason.

### Manage assessments

1. Create a test/evaluation and attach it to a program or session.
2. Add questions, the correct single-choice answers, and applicable scoring details.
3. Publish the form and open submissions when ready.
4. Close submissions, inspect answers, and score short-text responses.
5. Review the total and finalize results for trainees to see.

Scoring policies still listed as open must be settled before these controls are implemented. Do not assume a rating is a numeric mark.

### Export and back up

Open Records, select an export category and scope, and request the export. CSV is the proposed format pending confirmation.

For backup, choose the manual backup action and wait for its completion status. The intended destination is a dedicated directory on the office computer's Desktop, not the Desktop of a phone or another browser device. Do not treat a failed or still-running backup as successful. Restore instructions and the exact directory are not yet implemented or verified.

## Troubleshooting

| Situation | Planned user response |
| --- | --- |
| App does not load | Check office Wi-Fi and ask the coordinator whether the office computer and services are running. |
| Password forgotten or account disabled | Contact the coordinator. |
| Applications are closed | Check the program's application dates and contact the coordinator if needed. |
| Approval blocked by capacity | Admin reviews existing reservations/enrollments or adjusts capacity intentionally. |
| QR expired or check-in closed | Use the current QR while open, or ask admin for manual attendance. |
| File rejected | Check the accepted types and limit in US-13. |
| Assessment unavailable | Check enrollment and whether admin has opened submissions. |
| Session feedback unavailable | Ask the coordinator to check the session attendance record. |
| Backup fails | Keep the failure details and ask the operator to inspect the destination/storage; no restore command is specified yet. |

## Operator instructions still needed

After implementation, add verified startup/shutdown steps, the office app address, password reset instructions, backup/restore procedures, and recovery checks. Do not invent commands or claim deployment readiness before those checks exist.
