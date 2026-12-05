## Context

Annotations today have a kind (`entrance`, `loot`, `security`, `info`), a label, an optional note and a status. The five notes hold 14 annotations, almost all `info` markers for map icons. The trace tool produces the base plan only; it removes icons from the outline and reports nothing about them.

Measurements on the five screenshots:

- **ATM icon.** One glyph (a machine with a hand pointer), about 18 by 24 px, the same size in every crop regardless of map zoom. White when the ATM is inside the building, green when it is a towable ATM outside. The white glyph shows up as two bright blobs (brightness above 205): about 6 to 7 by 16 to 17 px, and about 10 to 11 by 13 px, with the second about 3 px right and 10 px below the first. This pair was found at Lombank (760, 687), ShoreFront (853, 532) and Payday Loans (349, 653), and nowhere else. The green glyph is below that brightness and does not produce the pair.
- **Light blocks on outer walls.** Every plan has blocks lighter than the floor that straddle an outer wall, roughly 45 to 50 px long and 10 to 18 px deep: Richardson west and east wall, Fleeca west wall, Payday Loans north and west wall, ShoreFront north wall, Lombank northwest corner. ShoreFront also has a long thin strip on the west wall of the main room, which is a different shape.
- **What they are.** At Richardson both blocks are verified doors. Elsewhere it is not known, and ShoreFront's reported front door has no block. The owner's call: treat only the confirmed ones as doors and mark the rest as numbered candidates to verify in game.

Door facts already in the notes mostly lack a position (Lombank's snap gun back door, Payday Loans' side, back and inner doors), so they stay in the text until a position is known.

## Goals / Non-Goals

**Goals:**
- Doors on the plan carry how they open, and that is visible at a glance.
- Unconfirmed doors are visible, numbered and clearly different from confirmed ones.
- Inside ATMs are marked as ATMs.
- The trace tool finds ATMs and door candidates, so a new location starts with suggested annotations.

**Non-Goals:**
- Recognising green (outside) ATM icons, bank icons or store icons.
- Detecting interior doorways. They can be annotated by hand as doors.
- Writing detected features into notes automatically. The tool prints suggestions; the note is edited by a person or a later skill.
- A fifth access state for lockpicking, or a state for doors that never open. The Payday Loans "can be lockpicked" entrance stays in the text; ShoreFront's dial door can be an `info` marker.
- A separate to-do list of unknown doors on the page.

## Decisions

### Annotation kinds: `door`, `atm`, `candidate`, `loot`, `security`, `info`
```yaml
- at: [85, 152]
  kind: door
  access: unknown        # open | snapgun | charge | unknown
  label: Back door
  status: verified
- at: [763, 697]
  kind: atm
  label: ATM
  status: verified
- at: [275, 434]
  kind: candidate
  label: Possible door, west wall
```
- `door` requires `access`. No other kind may have it.
- `candidate` has no `status` and no `access`: it is by definition unconfirmed. All other kinds keep the required `status`.
- `entrance` is removed, not kept as an alias. There are two uses, both migrated in this change, and one way to say "door" keeps later skills simple.
- The schema is a union discriminated on `kind`, so each rule above is enforced at build time with the note named in the error.
- *Alternative: a door with `access: unknown` and `status: reported` instead of a `candidate` kind.* Rejected: that says "a guide reports a door here", which is a different claim from "the map shows something that may be a door". The owner asked for candidates to be told apart.
- *Alternative: `status` on the access state separately from the door's existence.* Rejected as more structure than needed: a door seen on the map with unknown access is `verified` with `access: unknown`; once access comes from a guide the annotation becomes `reported`, and `verified` again after an own run.

### Marker appearance
- Doors are coloured by access: open green, snap gun amber, charge red, unknown grey.
- ATMs get their own colour; `loot`, `security` and `info` keep theirs.
- Candidates are drawn hollow with a dashed outline and the number inside, so they read as "not yet a fact".
- Colour never carries meaning alone: every marker is numbered and the legend states kind and access in words ("Door · snap gun · verified", "Possible door · to verify"). Doors and candidates are also square where every other marker is round.

### Detection lives in the trace tool
The tool already reads the pixels and already has to remove these features from the outline. After tracing it prints suggested annotations as YAML, ready to paste into a note. A `--features` flag prints the suggestions without writing a plan, so they can be produced for a plan that already exists.

**ATM detection.** Label bright regions (brightness above the floor band's upper limit). An ATM is a pair of regions matching the measured sizes and offset, with a tolerance of 2 px. The annotation point is the centre of the pair. The pair must lie on or within a few pixels of the floor region; this excludes anything on the background.

**Door candidate detection.** A block set into an outer wall shows up in the floor outline as a rectangular bump: out, along, and back in. The tool walks a coarser version of the outline (simplified at 3 px, so a chamfered corner counts as one corner) and reports a bump when its face is 35 to 90 px long, both sides are 8 to 24 px deep, both corners turn outward at close to a right angle, and the average brightness inside the bump differs from the median floor brightness by at least 8. The brightness test is what separates a door block from an ordinary alcove of the same size, which is floor-coloured. A block that does not touch a room (Fleeca's grey block) is found separately, as a small region of block size right next to the floor. The annotation point is the centre of the block, and the label names the wall by the direction the bump points ("Possible door, north wall").
- The size limits are options with these defaults, since they depend on map zoom. The length limit is wide because Richardson's showroom door is 82 px long while the others are 45 to 50.
- Detection runs on the screenshot after the `--paint` corrections, so the options recorded in a plan are also the right ones for `--features`.
- Results on the current crops, used as the acceptance check and met with the defaults: Richardson 2, Fleeca 1, Payday Loans 2, ShoreFront 1, Lombank 1; three ATMs as listed above; no ATM at Fleeca or Richardson; no false positives. ShoreFront's long thin strip does not match.
- *Tried first: morphological opening to isolate thin light features.* It cannot see a block attached to a room, because the structuring element fits across the wall line into the room.
- *Alternative: template matching on the glyph.* Not needed once green icons are out of scope; the blob pair is specific enough and stores nothing derived from the game's art.
- *Alternative: write candidates into the SVG.* Rejected: annotations are data in the note, and the plan stays two shape groups.

### Note migration
| Location | Removed | Kept or added |
| --- | --- | --- |
| Lombank | bank icon, outside ATM | ATM (south tip); candidate (northwest) |
| Fleeca | bank icon | toilet (`info`); candidate (west wall) |
| ShoreFront | bank icon, outside ATM | ATM (east wall); candidate (north wall) |
| Richardson | none | two doors (`access: unknown`, verified); safe (`loot`, reported) |
| Payday Loans | store icon | ATM (south wall); candidates (north wall, west wall) |

Richardson's doors get `access: unknown` because the note says we went in through the back door but not what it took. Notes that call the ATM markers "meaning unconfirmed" are corrected in the text: white is an inside ATM, green a towable one outside.

## Risks / Trade-offs

- [Door candidate detection may miss blocks or pick up furniture] → It only produces suggestions, and the expected counts above are checked before any note is changed. Misses can be added by hand.
- [The ATM blob sizes are measured on three samples] → Tolerances are options; a missed ATM is added by hand.
- [Removing `entrance` breaks any note still using it] → The build fails naming the note, and both uses are migrated here.
- [Candidates may stay unverified for a long time and clutter the plan] → Accepted; they are visually quiet, and removing one is deleting three lines.
- [Access states may prove too coarse (lockpick, keypad, key)] → Start with the owner's four; adding a state later is a one-line schema change plus a colour.

## Migration Plan

1. Add detection to the trace tool and check its output against the expected results.
2. Change the schema, component and styles.
3. Migrate the five notes in the same commit, so the build never sees `entrance`.
4. Build, preview, push; the existing workflow deploys.

Rollback: revert the commit.

## Open Questions

- Whether a light block is always a door. Collecting verified candidates will answer it; if it is, detection can suggest `door` directly.
