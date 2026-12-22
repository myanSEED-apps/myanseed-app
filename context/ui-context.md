# UI context

## Session attendance signature sheets

Attendance offers trainee QR check-in and coordinator manual check-in. The coordinator prints a roster with accepted/enrolled trainees and blank signature cells. Its corner QR opens an admin-only, session-specific check-in page; confirming a written signature marks that trainee present. See [current behavior](current-state.md#slice-00187--use-the-printed-roster-for-coordinator-check-in).

## Session editing and trainer assignment

Admin session cards expose Edit session. The inline form edits title, start/end times, location, description, and a checklist of active trainers assigned to the program. New session creation uses the same trainer checklist. Assigned trainer names appear on the session card.

## Signature sheets

Session Attendance opens a compact generator panel beside the generated-sheet list. The sheet takes its date and title from the selected session. A standalone coordinator page prints landscape pages with the logo and manual check-in QR above the table. Enrolled participant name, phone, email, age, education and position/organization are prefilled; Sign is blank. The page includes the admin-only roster check-in after the print preview. See [current behavior](current-state.md#slice-00190--use-session-date-and-refine-attendance-sheet-management).

Coordinator manual check-in uses a clearly labeled confirmation checkbox and prominent full-width action, stacked for phone use. Generated sheet rows include Delete followed by inline Confirm delete/Cancel actions; failed deletion keeps the sheet visible. A stale API 404 explains that the backend needs restarting. See [current behavior](current-state.md#slice-00191--identify-stale-api-for-sheet-deletion) and [delete cleanup](current-state.md#slice-00189--repair-manual-check-in-and-manage-generated-sheets).

Session editor cards use a bounded grid for fields and trainer assignment so the editor fits within the card. The session reorder handle uses a vertical three-dot mark.

## Attendance workspace

The session check-in view presents a clear heading, labeled session selector, Attendance records action, and primary Print session sheet action in one responsive workspace. The redundant Print missing list control is removed.

[Slice 0.0.183](current-state.md#slice-00183--put-analytics-and-exports-in-reports) keeps the dashboard and CSV/Excel actions on Reports and removes analytics cards from Applications.

[Slice 0.0.182](current-state.md#slice-00182--remove-duplicate-chart-and-complete-application-export) keeps a single seven-day application bar chart and includes all submitted registration answers in the application CSV.

[Slice 0.0.181](current-state.md#slice-00181--report-demographics-dashboard-and-trainee-withdrawal) moves demographic analytics into Reports, removes the generic application-status pie from Applications, and shows a responsive gender donut plus categorized horizontal bars. Pending applications in Explore expose a Withdraw action.

[Slice 0.0.180](current-state.md#slice-00180--expanded-registration-analytics) adds a status pie with a labeled legend and a seven-day application column chart, alongside status bars and the submission line chart.

[Slice 0.0.179](current-state.md#slice-00179--edit-questions-in-place) inserts the inline edit card below the question being edited and uses a vertical three-dot reorder handle.

[Slice 0.0.178](current-state.md#slice-00178--json-defaults-and-inline-registration-setup) keeps the question editor below its list, puts Publish last, uses separate fields for answer options, and places program cover art under a white left fade in the banner.

[Slice 0.0.177](current-state.md#slice-00177--inline-registration-editor-json-defaults-and-accepted-programs) keeps the question editor inline under its list with Publish below it, shows the program cover behind a left white fade in the banner, and excludes pending/rejected items from My programs.

[Slice 0.0.176](current-state.md#slice-00176--registration-question-drawer-and-choice-options) edits questions in a right-side drawer over a dimmed backdrop. Choice questions have separate option fields and Add option/remove controls.

[Slice 0.0.175](current-state.md#slice-00175--use-registration-questions-from-explore-apply) shows published registration questions in the Explore Apply modal, with a bounded scroll area for long forms and visible loading/error states.

[Slice 0.0.174](current-state.md#slice-00174--show-uploaded-resources-as-previewable-cards) displays admin resources as two-column desktop cards with Preview and Download actions, stacking to one column on narrow screens.

[Slice 0.0.173](current-state.md#slice-00173--hide-the-quick-dock-at-desktop-widths) keeps the fixed quick-navigation dock mobile-only; desktop uses the retractable sidebar.

[Slice 0.0.171](current-state.md#slice-00171--keep-the-quick-dock-on-compact-screens) keeps the horizontal quick-navigation dock on compact screens and hides it on desktop, where the retractable sidebar is used.

[Slice 0.0.170](current-state.md#slice-00170--hamburger-controlled-retractable-sidebar) adds a header hamburger control that retracts the desktop sidebar and restores it; at compact widths it opens the sliding drawer.

[Slice 0.0.169](current-state.md#slice-00169--default-registration-form-and-draggable-mobile-navigation) keeps the compact role-aware dock horizontally scrollable with touch and mouse drag, centers the active item, suppresses accidental clicks after a drag, and shows edge fades only when scrollable content exists in that direction.

[Slice 0.0.168](current-state.md#slice-00168--logo-watermark-profile-fit-and-mobile-dock) places a subtle logo watermark behind app content, keeps profile fields inside their desktop/mobile grid columns, and provides a fixed role-aware navigation dock on compact screens alongside the slide-out menu.

[Slice 0.0.167](current-state.md#slice-00167--shared-empty-states-across-data-screens) uses a shared pale-mint empty-state panel with a forest-green inbox icon, heading, short explanation, and optional primary action. Compact table states keep reduced height.

[Slice 0.0.165](current-state.md#slice-00165--role-authorized-resource-previews) adds Preview and Download actions to resource rows. Browser-readable PDFs, images, and text open in a modal; other file types offer a download fallback.

[Slice 0.0.164](current-state.md#slice-00164--solid-green-drawer-and-mint-workflow-cards) uses a solid forest-green sidebar with a sliding mobile drawer. Admin workflow artwork uses a shared solid pale-mint fill instead of gradient fills.

[Slice 0.0.163](current-state.md#slice-00163--myanseed-mint-and-forest-green-branding) uses the supplied MyanSeed logo, pale mint surfaces, sage borders, and a mint-to-forest sidebar gradient. Forest green identifies primary actions. Browser rendering remains unverified.

[Slice 0.0.162](current-state.md#slice-00162--hover-only-navigation-highlights) keeps workflow cards and action controls neutral at rest, applying green border emphasis only on hover.

[Slice 0.0.161](current-state.md#slice-00161--refined-admin-card-and-navigation-styling) tightens card corners, uses a yellow first card with green highlight borders, gives the banner a pale green-yellow treatment, and places New program below the sidebar program list.

[Slice 0.0.160](current-state.md#slice-00160--workflow-card-color-system) assigns red, blue, green and orange gradient artwork to the four workflow cards. The pale green admin banner remains the neutral context surface.

[Slice 0.0.159](current-state.md#slice-00159--program-deletion-confirmation-and-navigation-action) keeps New program in the left Programs navigation, removes it from the main program banner, and uses a pale green banner surface. Destructive deletion presents the related-record cleanup action only after the API reports dependencies.

[Slice 0.0.158](current-state.md#slice-00158--registration-review-and-insights) uses four equal cards in two columns, a green-to-yellow program banner, gradient outlines and stacked mobile shortcuts. Program-specific colors supersede the earlier monochrome direction here. Narrow applicant tables stack rows for inline review.

[Slice 0.0.157](current-state.md#slice-00157--roster-and-program-cleanup) removes the workflow arrows. Roster groups search, count and export/print controls above the table. Completion pairs the percentage fields and aligns each checkbox with its label. Resources uses an upload row above the file list. Controls wrap or stack on smaller screens.

In [Slice 0.0.156](current-state.md#slice-00156--group-program-workflows), the admin workspace emphasizes Applications with a full-width dark card and pending count. Other groups use a two-column grid that collapses on phones. A mobile program selector replaces the sidebar list. Registration uses compact field rows, wrapping question actions and stacked controls on smaller screens.

## Implemented UI

The first prototype implements a responsive role-based shell in `src/main.jsx`, `src/styles.css`, and `src/brand.css`. It uses black-and-white panels, borders, tables, forms, tags, compact navigation, and mobile navigation. Visible copy is intentionally short: one-word navigation labels where clear, short headings, and brief status text. The database status banner and signed-in email chip are hidden from the main layout. Generated shadcn/ui component files are not present; the current controls are local React/CSS equivalents.

## User-selected design direction — planned

- Minimal shadcn/ui interface, optimized for phones and usable on desktop.
- English-only text.
- Black and white palette; neutral borders and subdued surfaces may distinguish controls without introducing accent colors.
- Simple lists, tables, forms, and buttons; avoid decorative dashboard charts or animation.
- Communicate status and errors using text, not color alone.
- Trainee program detail uses only Overview, Schedule, and Materials at the first level; Materials owns Files, Tests, Evaluations, and Feedback.
- Admin uses compact tabs for Reports and People subviews.
- Admin program detail uses compact tabs for Applications, Sessions, Tests, and Feedback.
- Trainee program detail uses a Materials tab with Files, Tests, Evaluations, and Feedback sub-tabs.

## Proposed component use

Use a small shared set of buttons, inputs, text areas, labels, selects, single-choice/rating radio controls, tables/lists, dialogs, and confirmation messages. These are proposed roles for shadcn/ui components. Exact typography, spacing, and component variants remain unverified. The prototype's responsive CSS and role layouts are verified by successful production build, but not by browser automation.

Provide visible labels, keyboard focus, understandable validation, and usable phone layouts. Long tables may adapt to lists or horizontal scrolling when necessary. Keep primary navigation compact and role-specific.

Keep copy minimal. Prefer `New`, `Edit`, `Upload`, `All`, `Open`, and `Now` when context is clear. Use longer text only when it explains an error, permission, or required next step.

The current implementation slice is `0.0.95`. Exercise assessments use a file picker and submit action; admins and assigned trainers can download submitted files from their review screens. Admin assessment questions support answer keys and marks; short-text marks are entered in individual response review. Trainees see a View results action after grading, with a separate answer comparison and total marks screen. Their program Overview summarizes released assessment marks. The public login card shows only the authentication action, fields, and available account actions; it does not show the product title or local admin credentials. The sign-in heading is centered. The admin Reports tab row uses compact wrapping controls, and Admin Trainees/Trainers rows expose Reset password. Admin Reports omits Outcomes; Results summarizes program-wide trainee assessment submissions, grading status, and marks. Pending password-reset requests appear as a red outlined requester action and a red count badge on admin Settings navigation.

Both camera panels show a startup status, actionable camera errors, and a Retry camera button when needed. Manual QR entry remains available beneath sign-in and beside attendance. See [camera behavior and verification](current-state.md#slice-0083--repair-qr-camera-scanning).

Trainee profile QR controls use two stacked cards with distinct labels and guidance: Personal login QR and Attendance QR. Each opens a dark, blurred overlay with a labeled download. Private-use guidance remains visible on the login card and its overlay. New geometry uses 16px card spacing, 24px overlay padding/radius and square QR image corners (24 minus 24), with minimum 44px controls. Behavior is owned by [Current state](current-state.md#slice-0082--separate-private-login-and-attendance-qr).

Main screens no longer render helper paragraphs beneath titles or in empty states. Notices and validation errors remain available when an action needs explanation.

The current implementation slice is labeled `0.0.95` at the bottom of the sidebar. Increment this label for later implementation slices through `0.0.100`. Admin program entry is four cards—Applications, Sessions, Forms, Materials—with no banner or horizontal tab bar; each opens a focused screen and uses an arrow Back control. Forms opens an admin builder with Purpose, Title, Instructions, question input types, correct answer, and marks; Exercise is a separate file-upload type. Admin and assigned trainers can download Exercise submissions for review. Individual response review accepts manual marks for short text. Trainee results open in a dedicated screen with their answers, correct answers, and total. Program Overview summarizes released marks. Trainer has Sessions and Profile navigation. Sessions uses Program, Session, Start, End, and File controls; uploaded files are associated with the selected session. Profile includes Save, Request password reset, and Log out. Admin owns Forms and Materials management. In a trainee program, the first-level actions are large vertical buttons: Overview, Sessions, and Materials. The program banner is not shown on the menu. There is no outer Back-to-My-programs control. Each content screen opens with an arrow Back control to the program menu; the menu is not repeated below the screen content. Profile includes a `Show my QR` action and attendance guidance plus Log out; the QR opens in a dark blurred overlay card. Admin session screens include Show QR and Collect actions. Sessions display attendance as Attended, Absent, or Upcoming. The admin Reports tab row uses compact wrapping controls. Admin can reset trainer/trainee passwords to `myanseed1234!` from their account lists.

[Screens list](../docs/screens-list.md) owns screen responsibilities and states. [Navigation list](../docs/navigation-list.md) owns menu grouping and routes. Preserve these as proposals until verified against working UI. In Slice 0.0.85, trainee program Resources and Assessments show Back controls to the program menu; browser interaction verification is **unverified**. In Slice 0.0.87, trainers can read published tests and submitted answers for assigned programs, without assessment management controls.

Slice `0.0.102` adds the paid-program Transfer → password confirmation → Invoice flow and shows the trainee's current points at the top right of Explore. The current implementation label is `0.0.102`.

Slice `0.0.135` keeps Wallet Receive minimal with a grouped public-ID row, stacks recent transfer recipients vertically in a scrollable region, and contracts the Scan QR control while the recipient field is being typed. Wallet invoice downloads use a transaction/date/recipient filename. Browser visual verification remains unverified.

Slice `0.0.136` widens Wallet transfer content on desktop and makes Profile use a responsive two-column desktop form with a single-column mobile fallback. Browser visual verification remains unverified.

Slice `0.0.137` keeps admin minting finite through a temporary `10,000,000`-point treasury; the API returns the remaining source balance after each mint. The future source API is unverified.

Slice `0.0.138` adds an Admin Wallet navigation tab with a refreshable treasury balance card and total minted points card. Browser visual verification remains unverified.
