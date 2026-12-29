## 1. Colours

- [x] 1.1 In `src/layouts/Base.astro`, replace the light and dark page variables with the one dark set from the design, add `--heading`, and set `color-scheme: dark`
- [x] 1.2 Use `--heading` for `h1`, `h2`, `h3` and the site name
- [x] 1.3 Replace the light and dark floor plan variables with one set: today's dark marker colours with the new lot, floor and wall colours
- [x] 1.4 Update the comment about both colour schemes in `src/scripts/pin-tool.css`

## 2. Header and links

- [x] 2.1 Replace the line under the header with the 3 px sunset gradient
- [x] 2.2 Show the underline of links in the index tables only on hover and keyboard focus

## 3. Checks

- [x] 3.1 Run `pnpm build` and confirm that no `prefers-color-scheme` is left in `src/` or in the built CSS
- [x] 3.2 Measure the contrast of text, headings, secondary text, links and marks against the background: at least 4.5:1
- [x] 3.3 View the index, a location page with a plan, a general page and the map at desktop width and at 375 px, with the system preference on light and on dark
- [x] 3.4 Check that every door kind and a candidate marker are distinguishable on the new floor colour
- [x] 3.5 Check that the pin tool is readable on the dev server
- [x] 3.6 Show the user the softer body text and the index links, which were not in the preview
