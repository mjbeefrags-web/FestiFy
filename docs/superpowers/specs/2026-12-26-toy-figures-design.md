# Better artist figures: the smoked-out toy

**Why.** Next to the reference pictures the figures on stage look cheap: ball-and-tube bodies, mitten hands, a drawn-on face,
smooth cloth, flat light. They should hold up in a close-up the way the action figure in the "90210" video does.

**What.** Travis on stage (`rodeo`) and the giant (`mind`) first; the other twelve after those two are approved.

- A hard, glossy plastic toy, "a smoked out LEGO": a lean, muscled body with visible joints (shoulder, elbow, wrist, under the
  ribs), five-fingered hands, heavy dazed eyelids, moving a pose at a time. Haze hangs about him.
- Leather with grain, creases and seams; studs, a chunky zip, lapels edged in chipped white paint; hand-painted back and sleeves.
- Plaited braids that swing. Inked arms and chest.
- The giant: the same toy with no jacket, wet-looking, drawn spiral eyes, black under them, lit from the edges.

**Not.** A likeness of the real person's face; his real tattoos, logos or a real brand; a literal LEGO minifigure; anybody famous
taking drugs. No new moves, stage or crowd in this piece of work.

**Constraints.** Same skeleton and moves (`people.pack`). High and Ultra: at most 60,000 triangles and three 2048 px pictures a figure. Low
quality: a light version. No more than 2 ms a frame dearer on High. Flash limits and reduced motion as before.

**Approaches.** (1) *Reshape Blender Studio's Human Base Meshes* (public domain, CC0): right anatomy from the start. **Picked by the
user, 2026-12-26.** (2) Sculpt it all in code: nothing to download, but bodies, hands and faces are what goes wrong. (3) More
triangles in the old figures: the shapes themselves are too simple for that to help.

**How (builder's calls).** `art/festival/toy.py` poses the base body to our skeleton, slims and reshapes it, dresses it in cloth
that is longer than the limb so it creases, and bakes the fine detail of the heavy version (colour, bumps, gloss) onto a light one with its own
unwrapped sheet. Festi draws figures with a sheet through one extra branch of the existing shader; the old ones stay as they are.
The downloaded file stays out of the repository; the README says where to get it.

**Done when** both stand beside the reference pictures and the user says yes, the moves still work, and the checks pass.
