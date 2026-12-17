# Cycle 01 role permissions

| Capability | Admin / Coordinator | Trainer | Staff | Trainee |
| --- | --- | --- | --- | --- |
| Authenticate | Yes | Yes | Yes | Yes |
| Manage programs and lifecycle | Yes | No | No | No |
| Approve/reject applications | Yes | No | No | No |
| Assign trainers and staff | Yes | No | No | No |
| Access assigned programs | All | Assigned | Assigned | Approved/enrolled own access |
| Prepare sessions/resources | Yes | Assigned | Assigned session operations | Read own access |
| Record attendance | Confirm/correct | Review assigned | Record assigned session attendance | Present own QR |
| Manage assessments | Publish/grade | Prepare assigned work; no final authority | No | Submit own work |
| View results | Reports | Assigned learning outcomes | Minimum operational data | Own results |

Backend authorization is authoritative. Navigation hiding is only a usability layer. Trainer application decisions are not available; only coordinators can call the decision endpoint.

Implemented navigation: coordinator Programs, Reports, Settings; trainer My Programs, Sessions, Participants, Resources, Assessments, Results; staff Today, Attendance, Missing, Participants, Sync; trainee Explore, My Training, Attendance QR, Resources, Assessments, Results, Profile. A destination without an implemented workflow is documented here and remains unexposed until built.
