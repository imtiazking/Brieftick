# Vercel usage investigation (read-only) — 2026-12-01

Team: imis-projects-8e15dca0 (	eam_hhqI2hoyYXhIJachceL10BqK)
Window sampled: 2026-11-25 → 2026-12-02 (FOCUS billing charges)

## Observed EffectiveCost (approx.)

| Service | Effective USD |
| --- | ---: |
| Build CPU Minutes | 8.18 |
| Pro plan | 4.00 |
| Observability Events | 2.51 |
| Fluid Active CPU | 1.43 |
| Fluid Provisioned Memory | 0.78 |
| Function Invocations | 0.75 |
| Fast Origin Transfer | 0.44 |
| Deployment Storage | 0.28 |
| Function Storage | 0.17 |
| CDN / data transfer | ~0.16 |
| **Sample total** | **~18.71** |

Build CPU on orgeniq-platform-staging is the largest variable driver in this window. Runtime Fluid CPU / memory and function invocations are secondary. Observability events are material. CDN/data transfer is comparatively small.

## Visibility limits

- Billing charges API returned usage rows; remaining Pro credit balance is not exposed as a single “credit remaining” field in this endpoint.
- User-reported remaining credit (~$5 of $20 toward 25 Dec reset) should be confirmed in the Vercel dashboard Billing view.

## GitHub / automatic deployment triggers

- GitHub Actions orgeniq-qa.yml runs offline QA on push/PR to eature/ri-classification-triage and main — **not** a Vercel deploy.
- Vercel project orgeniq-platform-staging is Git-connected to imtiazking/Brieftick, production branch production/ri-golden-master.
- Pushing feature-branch commits can create **preview deployments** via Vercel Git integration (consumes Build CPU). Phase A commits should remain **local** until push is explicitly authorised.

## Recommendations

1. Keep Phase A–D local-only; one consolidated candidate deploy after Gate C/E.
2. Avoid push-triggered preview builds for design-only iterations.
3. Reuse READY deployment dpl_5wABVaTo5Ezo2LT5FxhEQM1KHaxK; promote by alias when approved.
4. Do not disable ingestion crons / required services without authorisation.
5. Prefer local serve / Next dev for design review.

Protected candidate: dpl_5wABVaTo5Ezo2LT5FxhEQM1KHaxK @ 1de8dc8.
