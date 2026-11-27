# Code standards

## Evidence boundary

The implementation uses React JSX, Vite, plain CSS, and Node's built-in test runner. Prettier is a development dependency and `npm run format` / `npm run format:check` cover source, tests, scripts, and HTML. TypeScript is still a planned migration, not an observed implementation convention. No linter configuration is present. Framework-specific conventions beyond the observed source are **unverified**.

## Current standards

- Preserve the existing project conventions once implementation is added.
- Do not claim a convention is established until it is supported by source, tests, configuration, or maintained documentation.
- Keep intended behavior separate from implemented behavior.
- After an implementation task, verify the final code and tests, then update only the affected context files.
- Mark unavailable or uncertain facts as `unverified`.
- Use `npm run build` for the frontend production build and `npm test` for the current baseline tests.
- Keep demo/browser-local behavior clearly separated from backend behavior until the local service is implemented.

## Future additions

When code is introduced, document only conventions supported by the codebase, such as naming, file organization, error handling, testing, formatting, linting, and dependency rules.
