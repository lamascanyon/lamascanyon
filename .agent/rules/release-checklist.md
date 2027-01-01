# Release Checklist (LamasCanyon)

Whenever a new version or feature is added and before creating/pushing a `v*.*.*` release tag, always update ALL of the following:
1. `package.json`: Bump `version`.
2. `CHANGELOG.md`: Add release notes for the new version at the top.
3. `src/i18n.ts`: Update `changelogItems` in all 6 languages (`tr`, `en`, `de`, `es`, `fr`, `ru`) for the in-app **Release Notes & Improvements** section.
4. `README.md`, `README.en.md`, `README.de.md`, `README.es.md`, `README.fr.md`, `README.ru.md`: Update version badges, installer filename, feature tables, and release notes.
5. `docs/index.html` & `docs/docs/index.html`: Update `softwareVersion`, download buttons, mockup titles, and feature descriptions across all 6 languages.
6. Run `npm run typecheck` and `npm run build` before committing, tagging, and pushing.
