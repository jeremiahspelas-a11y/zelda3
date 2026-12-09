# Original Player Select: copy and erase

Run `python checkpoints/title-file-management/apply.py` after the player-files
checkpoint. Neither the title movie nor the game world is changed.

Player Select now follows two separate confirmation flows. Copy lets the player
choose a registered source and an empty destination. It clones both the saved
opening and saved free-play state under a new slot identity. The destination
never replaces an occupied file. The named Erase confirmation starts with
Cancel focused; only the second explicit action deletes that slot. Both actions
exclude the unnumbered existing adventure. Registration can now return to file
select, as in the original, or go straight to the prologue.

The copied registration and both initial progress snapshots use one local
storage write. Later progress is written separately to the new generation key
and supersedes the initial snapshot. Older named slots keep their old progress
keys; new or reused slots use separate generations. Late writes from tabs that
have lost their registration are rejected. Erase removes the registration first
and cleans just that generation's exact two keys. Replay remains in memory.

Checks: `node checkpoints/title-file-management/test.mjs` validates copy,
independent progress, copy of copy, storage denial, stale-confirmation refusal,
erase, re-registration, stale browser tabs, and legacy preservation using the
live adapter. `node checkpoints/title-files/test.mjs` validates prior registration
and replay. Use the private preview for actual menu QA. No copyrighted assets,
accounts, registrations or adventure data are included in this checkpoint.
