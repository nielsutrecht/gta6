## 1. Detection in the trace tool

- [x] 1.1 Detect inside ATMs: find the pair of bright regions with the measured sizes and offset, on or next to the floor region
- [x] 1.2 Detect door candidates: rectangular bumps on the floor outline, and block-sized regions next to the floor, whose brightness differs from the median floor brightness
- [x] 1.3 Name the wall of each candidate by the compass direction the bump points
- [x] 1.4 Print the suggestions as frontmatter-format YAML after the trace report; say so when nothing is found
- [x] 1.5 Add `--features` (print suggestions, write nothing, no output path needed) and options for the candidate size range
- [x] 1.6 Run on all five screenshots and compare with the expected counts in the design; tune defaults until they match
- [x] 1.7 Stop point: if the expected counts cannot be reached without false positives, pause and revisit the detection approach with the owner

## 2. Annotation schema

- [x] 2.1 Replace the annotation schema in `src/content.config.ts` with a union on `kind`: `door` (requires `access` and `status`), `candidate` (no `status`, no `access`), and `atm`, `loot`, `security`, `info` (require `status`, no `access`)
- [x] 2.2 Remove the `entrance` kind

## 3. Display

- [x] 3.1 Update `FloorPlan.astro`: marker classes for the new kinds and for a door's access state; legend text for kind, access and status; "to verify" wording for candidates
- [x] 3.2 Update the stylesheet: colours per door access state, an ATM colour, and the hollow dashed candidate marker, for light and dark

## 4. Migrate the notes

- [x] 4.1 Lombank: remove the bank icon and outside ATM; relabel the inside ATM; add the detected candidate
- [x] 4.2 Fleeca: remove the bank icon; replace the grey block `info` marker with the detected candidate; keep the toilet
- [x] 4.3 ShoreFront: remove the bank icon and outside ATM; relabel the inside ATM; add the detected candidate
- [x] 4.4 Richardson: turn the two entrances into doors with `access: unknown`; keep the safe
- [x] 4.5 Payday Loans: remove the store icon; relabel the ATM; add the detected candidates
- [x] 4.6 Correct the note text that calls ATM markers "meaning unconfirmed": white is an inside ATM, green a towable ATM outside

## 5. Verification

- [x] 5.1 `pnpm build` succeeds; every location page shows at least one marker
- [x] 5.2 Preview: check every marker's position against its screenshot, the door colours, the candidate style and the legend wording, in light and dark
- [x] 5.3 Negative checks: `kind: entrance`, a door without `access`, `access: lockpick`, and `access` on an `atm` each fail the build naming the note
- [x] 5.4 `pnpm trace <screenshot> --features` on an existing plan prints suggestions and leaves the plan file unchanged

## 6. Ship

- [x] 6.1 Commit and push to `main`
- [x] 6.2 Watch the workflow run to success and check one plan on the live site
