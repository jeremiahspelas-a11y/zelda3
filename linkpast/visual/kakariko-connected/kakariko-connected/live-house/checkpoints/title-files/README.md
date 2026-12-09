# Player Select and corrected Triforce finish

`sh checkpoints/title-files/revise-gold.sh` re-renders the two movies with
the clean matching swatch on the lower-right gold piece. The geometry, flight,
music and timing from the previous version are preserved. The original
generated art for frame 02 remains available; the movie chapter now uses
the newly painted version. Frames 03/04 and the same private preview links
serve the corrected recent release. Older revisions remain in the site's
source history.

`python checkpoints/title-files/apply.py` installs the existing game’s
three file registrations and the new Start link after the title. Each player's
register record, story progress and Light World progress use separate storage
keys, with no migration or copying of the existing adventure. Unregistered
or bad slots cannot fall back to writing the existing game. The original
opening can still be replayed without writes. The original File Select cue
is optional; it starts only after the Music button is tapped.
Copy or erase are intentionally not added in this pass.

`node checkpoints/title-files/test.mjs` runs the exact game storage
adapter and ROM text name expansion for separate slots, legacy, invalid slots,
and replay with a controlled store. The named slot uses the existing 3D engine
and checks progress at existing checkpoints, not arbitrary scene resume.
