VOLTANLABS / DATABYTESPRITES
LEOZEUS GAMEPLAY ANIMATIONS - V1 REVIEW CANDIDATE

Start with Open_Leozeus_Gameplay_Review.html (standalone, offline).
Derived from Leovolt Gameplay Animation Suite V5. 21 clips / 115 cells;
256x256 cells; 9 columns x 21 rows; left facing; origin (128,231).
Same clip names, frame timing, loop rules, suggested handoffs and events
as the V5 source. The character atlas contains newly drawn Leozeus pose
keys, holds, translations, and digital reveal/dissolve frames.
FX atlas is reused byte-for-byte from Leovolt V5.

The V1 suite is a review candidate, not an approved animation release.
Check blink, sit/stand, pounce arc, landing, defeat and roar transitions
at 96px and 256px. Pose changes may be abrupt because key drawings
are not all individually inbetweened. The standing blink uses a closely matched open/closed pair derived from the
approved master; small drawing differences can remain. Reused effects
may need relocation for the larger body. Four transparent endpoints
are intentional: encounter-in and breakout begin invisible, downloaded
and switch-out finish invisible.

Files: character and FX atlases; timing JSON; frame audit; offline HTML
preview; three original pose sheets; approved static reference.
The original Leovolt/Leothor suites and approved Leozeus portrait are unchanged.
The manifest sprite ID is leozues to match the existing production roster.
Animation events are presentation timing cues only and must never apply
damage, Download spending, rewards, switching, or state transitions.
No repository changes or live runtime bindings made.
