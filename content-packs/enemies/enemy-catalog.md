# Enemy Creation Project — First Pack

This catalog records the first three original enemies added after the initial Testing Laboratory milestone.

## Rift Lantern

- **ID:** `riftLantern`
- **Unlock:** 38,000 score
- **Points:** 410
- **Dimensions:** 62 × 78
- **Movement archetype:** `orbit`
- **Behavior:** Drifts vertically along an orbital curve. As it approaches the player, its vertical path is gently pulled toward the player's lane.
- **Visual identity:** A suspended dark lantern framed by a warm golden diamond, with a small spectral flame and trailing filament.
- **Gameplay role:** An early advanced enemy that makes the player pay attention to both horizontal spacing and vertical timing.

## Mirror Wraith

- **ID:** `mirrorWraith`
- **Unlock:** 72,000 score
- **Points:** 610
- **Dimensions:** 82 × 68
- **Movement archetype:** `blink`
- **Behavior:** Uses the existing blink timing to shift vertically in brief, difficult-to-predict moments.
- **Visual identity:** A fractured mirror-like body with a cold cyan outline, a bright central fracture, and crimson eyes.
- **Gameplay role:** Disrupts predictable jump and flight timing without introducing a new collision rule.

## Grave Mantis

- **ID:** `graveMantis`
- **Unlock:** 108,000 score
- **Points:** 780
- **Dimensions:** 104 × 88
- **Movement archetype:** `dash`
- **Behavior:** Accelerates toward the player's vertical lane as it closes in.
- **Visual identity:** A dark insectoid torso, long angular scythes, pale green edge-lighting, and red eyes.
- **Gameplay role:** A high-pressure late-run pursuer that forces quick lane changes or a carefully timed defensive ability.

## Integration notes

- All three enemies are part of the shared `EXPANSION_ENEMIES` data list and therefore appear in the Entity Codex's unlock catalogue.
- `orbit` is a new movement archetype; `blink` and `dash` reuse existing movement logic.
- The Testing Laboratory checks ID uniqueness and confirms that all declared movement archetypes have update logic.
- These enemies award points and count toward the existing special-enemy defeat systems when defeated.
- Their source-level syntax and integration checks passed. Interactive gameplay balance and collision behavior still require browser testing.


## Rift Lancer, Tempest Herald and Prism Weaver — telegraphed elite family

These late-game specialists share a readable warning-before-commit rule. The player receives a lane cue before the enemy commits to its fast movement; during the warning, the enemy cannot slip through the player due to high world speed. The initial warning is scheduled using the distance to its approach point and the current effective travel rate, rather than a generic multi-second delay that could expire after the enemy had already passed.

- **Rift Lancer** — 195,000 score; 98 × 82; 1,360 points; 0.82-second lane lock and 0.44-second lunge
- **Tempest Herald** — 170,000 score; 106 × 84; 1,120 points; 0.78-second gust warning and 0.56-second dive
- **Prism Weaver** — 465,000 score; 102 × 88; 2,550 points; 1.05-second prism lock and 0.72-second weaving lunge

## Null Reaper

- **ID:** `nullReaper`
- **Unlock:** 650,000 score
- **Points:** 3,600
- **Dimensions:** 112 × 96
- **Movement archetype:** `reaper`
- **Behavior:** Approaches the player, announces a phase-shear trajectory with a visible lane line, pauses just outside the player's collision space, then sweeps through the locked vertical lane along a curved path. A close vertical evade can award 210 points and 14 FLOW once per lunge.
- **Visual identity:** A hooded black-violet silhouette with pale spectral eyes and a long crescent scythe. The warning uses a bright lavender target line; the committed attack leaves a brief curved arc.
- **Gameplay role:** A post-600K precision threat. It is dangerous if ignored, but its 0.92-second lock creates time to jump, reposition or use a defensive ability.

The Null Reaper has its own **NULL REAPER TEST** sandbox. It runs with records disabled, ambient spawns suppressed and Last Stand protection enabled so its warning, lane lock, lunge and near-miss accounting can be inspected independently.
