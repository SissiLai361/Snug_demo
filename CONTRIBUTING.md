# Contributing to Snug

Thanks for your interest. Snug is a hackathon prototype from Johns Hopkins University; issues and pull requests are welcome.

## Set up

```bash
npm install
npm run dev     # web app on :5173, API on :8787
npm test        # must pass before you open a pull request
```

## Ground rules

1. **Safety first.** Snug never changes therapy settings and never diagnoses. Any feature that would do so needs a written intended-use and regulatory assessment before code.
2. **Explain every rule.** Mask scoring, coach replies and risk points must produce a human-readable reason. Add or update the matching table in [`docs/METHODS.md`](docs/METHODS.md).
3. **Shared logic lives in `packages/core`.** Keep it pure (no network, no DOM) so the server and the browser compute identical results, and cover it with tests in `core.test.ts`.
4. **No real health data.** Use fictional patients only. Never commit personal data, photos of faces, or credentials.

## Common changes

**Tune a mask size threshold**
1. Edit `SIZE_RULES` in [`packages/core/src/maskFit.ts`](packages/core/src/maskFit.ts).
2. Update the sizing table in `docs/METHODS.md`.
3. Add a test case in `core.test.ts`.

**Add a risk factor**
1. Add an `add(points, reason)` call in [`packages/core/src/risk.ts`](packages/core/src/risk.ts).
2. Add a row to the risk table in `docs/METHODS.md`.
3. Add a test showing when it applies.

**Add a demo patient**
Add a fictional patient to [`packages/core/src/seed.ts`](packages/core/src/seed.ts); the server, patient app and Care Console pick it up automatically.

## Pull requests

Keep each pull request focused, describe what changed and why, and include a screenshot for visible changes. Continuous integration runs the tests and the production build on every pull request.
