VOLTANLABS / DATABYTESPRITES
LEOTHOR GAMEPLAY ANIMATIONS - V1 REVIEW CANDIDATE

Start with Open_Leothor_Gameplay_Review.html (standalone, offline).
Derived from Leovolt Gameplay Animation Suite V5. 21 clips / 115 cells;
256x256 cells; 9 columns x 21 rows; left facing; origin (128,231).
Same clip names, frame timing, loop rules, suggested handoffs and events
as the V5 source. The character atlas contains newly drawn Leothor pose
keys, holds, translations, and digital reveal/dissolve frames.
FX atlas is reused byte-for-byte from Leovolt V5.

The V1 suite is a review candidate, not an approved animation release.
Check blink, sit/stand, pounce arc, landing, defeat and roar transitions
at 96px and 256px. Pose changes may be abrupt because key drawings
are not all individually inbetweened. The standing blink drawing has
minor pose drift versus the approved standing master. Reused effects
may need relocation for the larger body. Four transparent endpoints
are intentional: encounter-in and breakout begin invisible, downloaded
and switch-out finish invisible.

Files: character and FX atlases; timing JSON; frame audit; offline HTML
preview; two original pose sheets; approved static reference.
The original Leovolt suite and approved Leothor portrait are unchanged.
Animation events are presentation timing cues only and must never apply
damage, Download spending, rewards, switching, or state transitions.
No repository changes or live runtime bindings made.

Viewer repair: restored all initialization variables and demo sequences; starts
in idle and supports the original playback controls. Art and timing unchanged.
