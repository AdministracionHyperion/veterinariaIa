# Platform config and logos rollout 2026-06-20 - 044467c

## Summary

- Branch: `codex/p18-release-prep-clean`
- Deployed code commit: `044467c09a739ef0ce324652b706101cbbcd8cd0`
- Commit subject: `feat(platform): add global config and logo controls`
- Rollout time: `2026-06-20 11:17:14 -05:00`
- Project: `vethosia-production`
- API live URL: `https://vetia-api-cwepwj6irq-uc.a.run.app`
- Hosting live URL: `https://vethosia-production.web.app`
- Scope: global system configuration, system jobs tunables, P2 capability matrix, entity/veterinary logo upload, Storage rules for logos, deep E2E flows.

## API rollout

- Previous live revision: `vetia-api-00053-jup`
- New live revision: `vetia-api-00055-qas`
- New revision tag: `platform-044467c`
- Tagged URL: `https://platform-044467c---vetia-api-cwepwj6irq-uc.a.run.app`
- Image: `us-central1-docker.pkg.dev/vethosia-production/vethosia-api/vetia-api:044467c`
- Image digest: `sha256:e2f57a2ed327e1fbc3db161a4c0c8a0230b7da12e7ba3cf4f2245003459aa7c9`
- Cloud Build id: `c6e07abf-3298-41fd-9ee6-c46b5bd7c57a`
- Traffic path: `0%` deploy, `10%` canary, then `100%` to `vetia-api-00055-qas`
- Rollback API revision: `vetia-api-00053-jup`

Validation:

- Tagged API `/v1/health`: `200`
- Tagged API `npm run smoke` with `SMOKE_BASE_URL`: PASS
- Live API `/v1/health`: `200`
- Live API `/v1/sistema/configuracion` without auth: `401`
- Cloud Run recent `ERROR` logs for `vetia-api-00055-qas`: none found in the checked 20 minute window.

## Firebase rules

- Command: `firebase deploy --only storage --project vethosia-production`
- Result: `storage.rules` compiled successfully and was released to `firebase.storage`.
- Firestore rules, indexes and Functions were not deployed in this rollout.

## Hosting rollout

- Build command: `VITE_API_BASE_URL=https://vetia-api-cwepwj6irq-uc.a.run.app npm run build`
- Build verifier: `verify-prod-build` PASS for `vethosia-production`
- Rollback channel: `predeploy-044467c`
- Rollback channel URL: `https://vethosia-production--predeploy-044467c-fen2etzg.web.app`
- Rollback channel release: `projects/vethosia-production/sites/vethosia-production/channels/predeploy-044467c/releases/1781971999011000`
- Rollback channel version: `projects/vethosia-production/sites/vethosia-production/versions/031b2a480856bfc8`
- Rollback channel expires: `2026-06-27T16:13:18.375437127Z`
- New live release: `projects/vethosia-production/sites/vethosia-production/channels/live/releases/1781972012761000`
- New live version: `projects/vethosia-production/sites/vethosia-production/versions/5df414f5964da2ec`
- New live release time: `2026-06-20T16:13:32.761Z`

Postdeploy checks:

- Hosting live root `https://vethosia-production.web.app`: `200`
- Live bundle JS asset: `assets/index-DGVCCK8a.js`
- Live bundle contains API base `https://vetia-api-cwepwj6irq-uc.a.run.app`: yes
- Live bundle contains `localhost:`: no
- Known local-config fallback text remains bundled but `verify-prod-build` passed and the live Firebase project is `vethosia-production`.

## Local test evidence

- `api npm run typecheck`: PASS
- `api npm run test:unit`: PASS, 43 suites / 453 tests
- `api npm run build`: PASS
- `api npm run test:rules` against active emulators: PASS, 2 suites / 43 tests
- `frontend npm run typecheck`: PASS
- `frontend npm run test:run`: PASS, 79 files / 346 tests
- `frontend npm run build`: PASS, `verify-prod-build` OK
- `npx playwright test e2e/deep-flows.spec.ts --project=chromium`: PASS, 3/3
- `npx playwright test e2e/roles-principales.spec.ts e2e/deep-flows.spec.ts --project=chromium`: PASS, 9/9
- `api npm run lint`: PASS with four existing warnings outside this rollout scope
- Touched frontend files targeted ESLint: PASS with three existing `SuperAdmin.tsx` dependency warnings
- Full `frontend npm run lint`: still fails on pre-existing unrelated lint debt outside this rollout scope.

## External domain note

- `https://vethosia.com` and `https://www.vethosia.com` timed out during postdeploy smoke.
- DNS observed: `vethosia.com A 2.57.91.91`, `www.vethosia.com CNAME vethosia.com`.
- HTTP for both domains responds from `Server: hcdn`, not Firebase Hosting.
- The Firebase live site deployed in this rollout is reachable at `https://vethosia-production.web.app`.
- Fixing the custom domain requires DNS/Hosting provider changes outside this repo deploy.

## Safe operations confirmed

- No secrets printed.
- No real users, claims or tenant memberships changed.
- No real clinical records created or approved.
- No jobs were manually executed in production.
- No Cloud Functions deploy.
- No Firestore rules/index deploy.
- No Wompi, DIAN, WhatsApp or real email activation.

## Rollback

API rollback:

```powershell
gcloud run services update-traffic vetia-api `
  --region us-central1 `
  --project vethosia-production `
  --to-revisions vetia-api-00053-jup=100
```

Hosting rollback:

```powershell
firebase hosting:clone "vethosia-production:predeploy-044467c" "vethosia-production:live" --project vethosia-production
```

## Status

`PROD DEPLOY COMPLETED` for Cloud Run API, Firebase Storage rules and Firebase Hosting live.
