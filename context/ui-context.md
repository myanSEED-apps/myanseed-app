# UI context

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
