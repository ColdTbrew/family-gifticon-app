# Repository Guidelines

## Project Structure & Module Organization
- `README.md`: project overview, goals, and branch strategy.
- `docs/PRD.md`: MVP scope and product requirements.
- `docs/ISSUES.md`: prioritized implementation checklist (`P0`, `P1`).
- `.github/ISSUE_TEMPLATE/`: issue templates for bug reports and feature requests.

Runtime routes live in `app/`, shared UI in `components/`, and data/helpers in `lib/`. Keep automated tests in `tests/` and static assets in `public/`.

## Build, Test, and Development Commands
Use the installed dependency versions; do not downgrade packages. Development and verification commands:
- `npm run dev`: local Next.js development server.
- `npx tsc --noEmit`: TypeScript checks.
- `npm run build`: production build.
- `npx opennextjs-cloudflare build`: Cloudflare Worker bundle.
- `node tests/gifticon-ui.test.cjs`: presentation and calendar regression tests.
- `node tests/gifticon-data.test.cjs`: non-fatal profile lookup regression tests.

Git and documentation commands:
- `git checkout develop`: start from the integration branch.
- `git checkout -b feature/<short-topic>`: create a feature branch.
- `rg --files docs .github`: quickly inspect planning and template files.
- `git log --oneline -n 10`: review recent commit style before committing.


## Coding Style & Naming Conventions
- Write concise Markdown with clear `#`/`##` headings and short bullet lists.
- Keep one topic per section; prefer relative links (for example, `docs/PRD.md`).
- Follow branch naming from README: `feature/<scope>`.
- Use descriptive file names; keep docs consistent with existing patterns such as `PRD.md` and `ISSUES.md`.

## Testing Guidelines
Regression tests use Node’s test runner and the installed Jiti TypeScript loader.
- Document manual verification steps in each PR (what was tested and expected result).
- For new code, add tests in `tests/` and document how to run them in both `README.md` and this guide.
- Treat `docs/ISSUES.md` P0 items as the minimum regression checklist for MVP-related changes.

## Commit & Pull Request Guidelines
- Use imperative, summary-style commit subjects, matching existing history (example: `Initialize project structure and planning docs`).
- Keep commits focused to one logical change.
- PRs should include:
  - purpose and scope,
  - linked issue (if applicable),
  - list of changed files/docs,
  - screenshots or recordings for UI changes.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
