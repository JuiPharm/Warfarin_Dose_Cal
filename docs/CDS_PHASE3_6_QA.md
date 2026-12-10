# BHH Warfarin CDS candidate 0.6 — QA release record
## Completed in source (Phase 3–6)
- Phase 3: independently authored 38-entry screening dictionary with aliases, temporal status, potential effects, uncertainty and source; all co-medications route to context review in QA. This is not a comprehensive or validated drug interaction database, nor a natural-language medication reconciliation engine.
- Phase 4: initiation, bleeding/reversal and procedure/bridging review checklists (18 items total). No drug orders; emergency route takes priority. Checklists are on separate review page, not transmitted between pages.
- Phase 5: modular workflow displays medication findings, exact same-dose gate, UTC calendar dates, dispensing from actual schedule, conservative split-packet no leftover reuse across days, separate TTR target with invalid/duplicate data rejection, continuous linear interpolation and explicit >90 day gap exclusion. User confirms maintenance-only data; first six weeks are NOT automatically excluded. NICE AF six-month eligibility is a reminder, not a validated reporting rule.
- Paired offline builds: standalone.html + standalone-review.html. Put both in same directory; no external assets or API connection required, external reference links require network. Source parity and static CSP checked; actual browser not verified. Rebuild with node scripts/build-offline.js.
- Phase 6: executable regression runner, integration tests and optional browser smoke script; baseline main preserved.

## Verified in connector JavaScript environment
Re-fetched committed code: 26 review cases, 27 safety gate cases, 14 interaction/advanced cases, 14 pharmacy/TTR cases, 10 integrated engine cases (91 total), syntax compilation, static DOM ID checks, embedded scripts matching modular source (4 main + 2 review, intended local link changes), no external script/CSS assets, offline connect-src none. Not clinical test cases or a real browser run. Local raw GitHub network access was unavailable; browser test is NOT executed. No CI result claimed. Run node scripts/test-qa.js locally. Optional browser: with playwright + Chromium installed, node tests/browser-smoke.cjs. Do not use legacy test_syntax.js as validation.

## Mandatory gates BEFORE any merge/deployment
1. PTC-approved BHH protocols, indications/target INR, maintenance nomogram and monitoring, initiation/reversal/bridging/restart rules; independent clinical pharmacist and physician review, versioned rule evidence, exceptions and sign-off. Candidate currently only computes unchanged weekly-dose synthetic arithmetic for eligible OPD AF/VTE cases; it does not preserve a verified prior day-by-day regimen and does not implement approved auto adjustment.
2. Drug master mapping (Thai/English aliases, brands, strengths and product), independent interaction database validation and completeness; no unmatched entry interpreted as safe. Review contradictory medication statements and interaction timing.
3. Browser E2E on desktop/mobile, Thai time zone, leap/date boundaries, stale result invalidation, offline file:// behavior, screen reader, responsive layout, calendar vs dispense reconciliation. Validate printing and EMR output in a later approved release; both are disabled here. QA note must never be imported as patient orders.
4. Confirm TTR method, first-six-weeks exclusion and maintenance duration/target changes, duplicate dates and long gaps, validate against reference dataset. Confirm actual half-tablet policy and product appearance/stability.
5. Security/privacy review, rollback plan, branch protection, release tag and backup, controlled UAT and approval. Do not deploy this draft. Main remains at 2193c3e336b0a89209a1e8598e1848ba6185512b. Prior production deficiencies remain and require separate governance action; no claim existing production is safe.

## Evidence sources (reviewed 2026-12-10; local review pending)
- UC San Diego warfarin drug interactions: https://prod.health.ucsd.edu/for-health-care-professionals/anticoagulation-guidelines/warfarin/drug-interactions/
- NHS SPS monitoring: https://sps.nhs.uk/monitorings/warfarin-monitoring/
- ACC bleeding consensus 2020: https://www.acc.org/latest-in-cardiology/ten-points-to-remember/2020/07/10/11/26/2020-acc-expert-consensus-decision-pathway-on-bleeding
- CHEST perioperative guideline 2022: https://pubmed.ncbi.nlm.nih.gov/35964704/
- NICE NG196 1.6.10: https://www.nice.org.uk/guidance/NG196/chapter/recommendations
- CHEST 2012 §3.2: https://pmc.ncbi.nlm.nih.gov/articles/PMC3278055/

No patient data, no external deployment and no automatic clinical orders. Prior Phase 1/2 docs are historical; this release record supersedes their offline/test status.
