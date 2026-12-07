VOLTANLABS / DATABYTESPRITES
LEOVOLT GAMEPLAY ANIMATIONS • Review build 5 / Victory Roar finish

Start here: Open_Leovolt_Gameplay_Review.html (no internet required).
Pick an animation or try Rest, Battle and Download sequences from the demo buttons.
Inspect individual frames, check timing at actual portrait size, and toggle
effects or facing. One-shot clips play once unless part of a demo playlist.

PACK CONTENTS
21 clips / 115 frames, full-color transparent PNGs, 256 x 256 cells.
Leovolt_Gameplay_Atlas.png + Leovolt_Gameplay_Atlas.json: character layer and timing.
Leovolt_Gameplay_FX.png: optional effect overlay, same layout; composite above the sprite.
The Motion Bench can import the character PNG + JSON as a new Leovolt pass.

INTEGRATION NOTES
One named clip per row; frames packed from column zero. Asset faces left;
mirror both art and effects around the X origin for a right-facing view.
Origin: (128, 231), in cell pixels. Align it with your stage anchor.
durationsMs entries are indexed by frame. Events use zero-based frame indices;
fire them once on entering a frame, even when a slow tick skips past it.
Use your battle state as the source of truth. The manifest's onComplete is
a suggested visual handoff, not a gameplay action. Damage, evade, download,
switching, and fainting stay owned by the battle / scanner runtime. If there
is no onComplete, hold the last frame until the runtime selects another clip.
Animations are visual candidates, not new canonical moves or balancing changes.
The original character poses are retained. Selected poses have matched scale
and a ground anchor. Resting idles do not use body scaling or texture warps.
Standing and seated idles animate the eyelids; sleep and the deep stance hold.
Volt Pounce retains the core move, with battle-stance entry and exit frames.
No repository changes, publishing, or live game integration were made.

CLIPS
idle: Standing idle
blink: Blink
sit-down: Sit down
sit-idle: Sitting idle
sit-blink: Sitting blink
stand-up: Stand up
sleep: Sleeping
battle-ready: Battle stance
claw-swipe: Claw swipe
volt-pounce: Volt pounce
voltricity-burst: Voltricity burst
guard: Guard
dodge: Dodge back
hit: Take hit
low-hp: Low HP idle
faint: Faint
victory: Victory roar
encounter-in: Wild encounter
downloaded: Download success
breakout: DataByteCoin breakout
switch-out: Switch out

V3: New rounded eyelid cels for standing and sitting. All other clips,
frame counts, timing, events, dimensions, ground anchor and FX are unchanged.

V4: Reviewed all 21 clips and checked 27 exact art handoffs. No runtime changes.
Volt Pounce: corrected individual key drawing scale without flattening the jump.
Sit and stand: matched the shared in-between drawing to the side of the planted paw.
Victory in V4: changed the rise pose only; the roar was unmodified.
Faint: first frame matches the low-HP hold, fixed pre-collapse floor penetration.
Guard and Take Hit: every frame remains identical to V3.
The offline viewer separates victory and defeat. No game action or damage changed.
Leovolt_Opening_Frame_Audit.json records the V4 pass plus the V5 ending change.

V5: Victory Roar uses the same scale-matched standing drawing for its finish
as for its rise. It holds that frame until the game changes state, instead of
immediately swapping back to the larger idle drawing. Exactly one atlas frame
changed versus V4; other clips, timing and effects are unchanged.
