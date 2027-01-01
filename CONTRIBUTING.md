# Contributing to Across the Neman

When reporting a problem, include the game version, browser, truck, route and steps to reproduce it. For a map issue, press F4, click the affected spot and paste the coordinates with a screenshot. Check screenshots and performance reports for personal information before sharing them.

## Choose a starting point

- **Map edits.** Follow the [mapping guide](docs/mapping.md). For an intersection change, show the same camera angle before and after the edit. Drive through it in both directions.
- **Vehicles.** Compare the mail van and bread truck in src/gazelle.js. Check wheelbase, overhangs and turning radius in src/vehicle-specs.js. Test a yard exit, reversing and unloading.
- **Deliveries.** Start with the bread run in src/contracts.js. Check service bays in src/companies.js, cargo compatibility in src/cargo.js and the load after each stop in tests/city.cjs.

Keep each change focused. Document the source, licence and processing of new data in THIRD_PARTY.md. Keep private extracts, browser profiles and build output out of commits.

## Local checks

Run these commands from the repository root.

```sh
npm ci
npm run lint
npm run format:check
npm run map:check
python3 tests/map_import.py
npx playwright install chromium
npm test
npm run package
python3 tests/distribution.py
```

Python 3.10+ is required for the import tools and the two standalone Python checks. The browser suite uses Chromium and a test build in .trial/. Package the production build with the zip utility. Check that the playable ZIP opens offline and contains map-source/, LICENSE, THIRD_PARTY.md and THREE-LICENSE.txt.

Describe the observed problem, your change and the scenarios you verified. Keep documentation in English and preserve the local spellings of place names in the game.
