# Tide

A private, offline cycle and perimenopause companion. Installable on Android from Chrome.

- **Private:** all data lives in the browser's IndexedDB on the device. No accounts, no analytics.
- **Offline:** a service worker caches the whole app. Online only to refresh the research library or when the user asks Claude.
- **Research-based:** STRAW+10 staging, FIGO normal limits, NICE heavy-bleeding signs, the Menopause Rating Scale, and a graded research library (`src/content/research.json`).

## Develop

```bash
npm install
npm run dev
npm test
npm run build
```

Deploys to GitHub Pages from `main` via `.github/workflows/deploy.yml`. Set Pages to "GitHub Actions" in the repository settings.

## Structure

- `src/engine/` cycle detection, predictions, phases, statistics, STRAW+10 markers, doctor flags, insights (pure functions, tested in `tests/`)
- `src/data/` IndexedDB store, Clue importer, backup and CSV export
- `src/screens/` Today, Calendar, Insights, Journey, You
- `src/viz/` SVG charts
- `src/ai/` Ask Claude (runs in the browser with the user's own API key)

Never commit personal data or backups. `.gitignore` excludes `private/` and backup files.
