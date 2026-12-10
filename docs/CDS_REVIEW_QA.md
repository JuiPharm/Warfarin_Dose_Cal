# CDS Review candidate 0.1 (QA only)

Independent implementation using MED Library as a functional benchmark (workflow separation, medication recognition and temporal context, prior INR, safety review). No third-party source or assets copied. Existing clinical engine, pharmacy planning and TTR remain unchanged. This candidate does not enable patient care or automatic dose recommendations; do not enter patient data. No data transmission or persistence is implemented in the new page.

## Run
Open cds-review.html, or click the QA link in index.html. Run node tests/cds-review.test.js. All 26 synthetic engine cases were exercised in JavaScript before commit; browser integration, CI and clinical validation remain outstanding.

## Release gates
- Review existing legacy rule engine separately: high-INR branch can still generate regimen; major-bleed screening after INR/dose validation; stale target dose and output on input changes; automatic APS target; minor bleeding handling; interaction modifiers and follow-up. Do not merge or deploy until reviewed.
- Confirm clinical approval, locally approved targets and rules, detailed initiation/reversal/periprocedural modules, drug interaction data and monitoring with PTC.
- Integrate review gate with main app and invalidate all downstream outputs on input changes; validate print/export and offline standalone build; keep legacy calculator unchanged until regression and clinical sign-off.
- Browser smoke, accessibility, privacy, security, formulary checks, regression against approved cases. No actual patient data in GitHub.

## Sources
- https://thrombosiscanada.ca/hcp/practice/clinical_guides?guideID=45&language=en-ca
- https://www.thrombosiscanada.ca/hcp/practice/clinical_guides?guideID=WARFARIN&language=en-ca
- https://pmc.ncbi.nlm.nih.gov/articles/PMC3278055/
- https://www.nice.org.uk/guidance/NG196/chapter/recommendations

Interaction examples are a limited screening dictionary requiring independent clinical review. INR >=4.5 is a QA review trigger, not a reversal/treatment threshold. All paths return no order.
