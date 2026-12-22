# Angkor Hero (វីរបុរសអង្គរ): 2D Run-and-Gun Plan

Based on the roadmap in https://github.com/kovsuny300-rgb/rambo-game (README: 5-phase run-and-gun architecture), adapted to a **Khmer setting**: forest and Angkor Wat, **3 levels**, English/Khmer UI.

> Working title: **"Angkor Hero / វីរបុរសអង្គរ"**. "Rambo" is a trademarked film name, so it shouldn't be used as the public title. You can rename this later in one place (`GameConfig` plus the localization tables).

---

# Project Overview
- **Game Title:** Angkor Hero (វីរបុរសអង្គរ), working title
- **High-Level Concept:** A Khmer commando fights through the Phnom Kulen forest and jungle temple ruins to Angkor Wat. Armed looters are trying to steal the temple's treasures, and he stops them, rescues captured villagers and archaeologists, and defeats a boss at the end of each level.
- **Players:** Single player against AI
- **Inspiration / Reference Games:** Contra, Metal Slug, Broforce (run-and-gun), plus the repo roadmap
- **Tone / Art Direction:** Bright, heroic pixel art (16 px per unit, 480×270 internal resolution scaled up). Khmer motifs: naga balustrades, apsara carvings, lotus towers, banyan roots, sunset over Angkor's five towers. Enemies are generic **looters/mercenaries**. The temple itself is never destroyed; only enemy crates, barrels and vehicles are destructible (respectful treatment of a UNESCO heritage site).
- **Target Platform:** PC (StandaloneWindows64), keyboard/mouse and gamepad
- **Screen Orientation / Resolution:** Landscape 1920×1080 (Pixel Perfect reference 480×270)
- **Render Pipeline:** URP with a **2D Renderer** (replaces the tutorial's 3D Universal Renderer)

---

# Game Mechanics

## Core Gameplay Loop
1. **Advance**: run right through a level split into segments, jumping across platforms, river logs, tree branches and temple ledges.
2. **Fight**: shoot in 8 directions, throw grenades, and dodge infantry, snipers and turrets. Pick up weapon crates (M60, RPG, Spread) with limited ammo.
3. **Rescue**: free tied-up **villagers/archaeologists (POWs)**. Each gives points and sometimes drops a weapon or a life.
4. **Arena lock**: the camera locks for a mini-fight or boss. Clear it to move on.
5. **Boss**: a multi-phase boss ends each level. Results screen shows score, rescues, time, accuracy and stars, and saves progress. The next level unlocks.

This works for two reasons. Short, readable combat beats give a steady stream of small victories (competence, in Self-Determination Theory terms). Rescues and star ratings give Achiever-type players a reason to replay and Explorer types a reason to look for hidden POWs (Bartle). Bosses with clearly telegraphed phases create a "learn, then master" tension curve (the Mechanics → Dynamics → Aesthetics chain in the MDA framework: challenge leads to mastery).

## The 3 Levels
| # | Scene | Setting | Enemies / Hazards | Boss |
|---|---|---|---|---|
| 1 | `Level01_KulenForest` | **ព្រៃភ្នំគូលេន** Phnom Kulen forest: dense jungle, waterfall, river logs, rope bridges | Grunts, knife rushers, tree snipers, spike traps | **Looter Armored Truck**: rams, mounted gun, grenade lob (2 phases) |
| 2 | `Level02_TempleRuins` | **ប្រាសាទតាព្រហ្ម**-style ruins: banyan roots over stone, collapsed galleries, looter outpost | + Machine-gun nests, mortar crews, explosive barrels, falling-rock hazards | **Looter Helicopter**: strafing runs, rockets, drops troops (3 phases) |
| 3 | `Level03_AngkorWat` | **អង្គរវត្ត** Angkor Wat: naga causeway over the moat, outer gallery bas-reliefs, inner courtyards, sunset with the five towers in parallax | All enemy types, shielded elites, turrets | **Warlord in Mech Walker**: flamethrower, missiles, shield phase, final on-foot phase (3 phases) |

## Controls and Input Methods
New Input System (already active), using a new `InputActionAsset` with **Keyboard&Mouse** and **Gamepad** schemes:

| Action | Keyboard/Mouse | Gamepad |
|---|---|---|
| Move | A/D or ←/→ | Left stick / D-pad |
| Aim (8-dir) | W/S + direction, or hold **Shift** to aim in place | Left stick (hold RB to aim in place) |
| Jump | Space | A / Cross |
| Crouch / drop through platform | S / ↓ (+Space) | Down / Down+A |
| Shoot | J or Left Mouse | X / Square |
| Grenade | K or Right Mouse | B / Circle |
| Pause | Esc | Start |

The controls use input buffering (0.1 s), coyote time (0.1 s) and variable jump height so they feel forgiving. Aim snaps to 8 directions for arcade readability.

---

# UI
All UI uses **UI Toolkit** (UXML/USS) because only UI Toolkit's **Advanced Text Generator** shapes Khmer script correctly: subscript consonants (ជើង), vowel reordering and coeng. TextMeshPro does not shape Khmer properly. ATG is enabled in Project Settings → UI Toolkit → *Enable Advanced Text Generator*, and set via `-unity-text-generator: advanced;` in USS. Font: **Noto Sans Khmer** (SIL Open Font License), used as a dynamic font asset since ATG does not support static font assets.

The current uGUI `Regabait_HUD` and the tutorial UI are removed along with the tutorial content.

### Main Menu
```
┌──────────────────────────────────────────────┐
│   [Angkor Wat sunset parallax, animated]     │
│                                              │
│          វីរបុរសអង្គរ                         │
│          ANGKOR HERO                         │
│                                              │
│          ▶ ចាប់ផ្តើម / START                  │
│            ជ្រើសវគ្គ / LEVEL SELECT           │
│            ការកំណត់ / SETTINGS                │
│            ចាកចេញ / QUIT                      │
│                         [ខ្មែរ | EN] toggle  │
└──────────────────────────────────────────────┘
```
### Level Select
Three cards (forest, ruins, Angkor Wat thumbnails). Each shows its name in the current language, best score, stars (★★★) and a lock icon if not yet unlocked.

### In-Game HUD
```
┌──────────────────────────────────────────────┐
│ ♥♥♥  x3 lives   SCORE 0012400    វគ្គ 1-2    │
│ [M60 icon] ∞/120   💣 x5        🧍 2/5 rescued│
│                                              │
│              (gameplay)                      │
│                                              │
│   ══════ BOSS: LOOTER TRUCK ══════ [██████░] │  ← only during boss
└──────────────────────────────────────────────┘
```
### Other Screens
- **Pause:** Resume / Restart / Settings / Quit to Menu.
- **Results:** Score, Time, Rescues, Accuracy, Stars, then Next Level.
- **Game Over:** Continue (costs score) / Retry / Menu.
- **Settings:** Language (ខ្មែរ/English), Music/SFX volume (AudioMixer), Fullscreen, Control rebinding.

Readability: large text (Khmer glyphs need about 1.2× more line height, which is set in USS), high-contrast outlined labels, controller-navigable focus rings, and HUD elements kept at the screen corners so they don't cover gameplay.

---

# Key Asset & Context

### Project state findings
- Unity 6000.7.1f1, URP 17.7, Input System 6.7, Cinemachine 6.7, uGUI 2.7. No 2D packages yet, and no 2D Renderer.
- Current renderer is `PC_Renderer` (3D UniversalRendererData) in `Assets/SourceFiles/Settings/PC_RPAsset.asset`.
- **Enter Play Mode Options: Domain Reload AND Scene Reload are disabled.** All static state (events, singletons, pools) must be reset with `[RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]`.
- No Khmer-capable font in the project. Only Inter and LiberationSans, neither of which has Khmer glyphs.
- The project is a Git repo, pushed to `kovsuny300-rgb/Test_Game` (main). The tutorial content stays recoverable from Git history.

### Packages to add (latest versions compatible with 6000.7, checked at install)
- `com.unity.2d.sprite`, `com.unity.2d.tilemap`, `com.unity.2d.tilemap.extras` (Rule/Animated tiles)
- `com.unity.2d.animation` (sprite-sheet flipbook animation), optional `com.unity.2d.psdimporter`
- `com.unity.localization` (String Tables en/km plus Smart Strings)
- Remove `com.unity.learn.iet-framework` (tutorial framework) with the tutorial content

### Folder structure (new)
```
Assets/AngkorHero/
  Art/        Characters/, Enemies/, Bosses/, Tiles/, Backgrounds/{Forest,Ruins,AngkorWat}/, Props/, VFX/, UI/
  Audio/      Music/, SFX/, AngkorHero.mixer
  Data/       Weapons/*.asset, Enemies/*.asset, Bosses/*.asset, Levels/*.asset, Difficulty/*.asset
  Fonts/      NotoSansKhmer-*.ttf (+ dynamic FontAsset)
  Input/      AngkorHeroControls.inputactions
  Localization/  Locales (en, km), StringTable "UI", "Story"
  Prefabs/    Player/, Enemies/, Bosses/, Projectiles/, Pickups/, Props/, Level/
  Scenes/     Bootstrap, MainMenu, Level01_KulenForest, Level02_TempleRuins, Level03_AngkorWat, Sandbox
  Scripts/    (see below, single asmdef AngkorHero.Runtime + AngkorHero.Editor)
  Settings/   Renderer2D.asset, AngkorHero_URP.asset
  UI/         UXML/, USS/, PanelSettings.asset, Themes/
```

### Scripts (class names follow the repo README)
| Area | Scripts | Key API |
|---|---|---|
| Core | `GameManager`, `SceneLoader`, `GameConfig` (SO), `EventBus`, `StaticResetter` | `GameManager.LoadLevel(int)`, `EventBus.Raise<T>(T)` / `Subscribe<T>` |
| FSM | `StateMachine<T>`, `IState` | `Enter()`, `Tick(float)`, `FixedTick()`, `Exit()` |
| Player | `RamboController` (FSM: Idle/Run/Jump/Fall/Crouch/Hurt/Dead), `PlayerInputReader`, `GroundChecker`, `PlayerAnimator` | `Rigidbody2D` velocity-based movement, coyote/jump buffer |
| Weapons | `WeaponSystem`, `WeaponData` (SO), `Projectile`, `Grenade`, `ProjectilePool` (`UnityEngine.Pool.ObjectPool<T>`), `WeaponPickup` | `WeaponSystem.Fire(Vector2 dir)`, `Equip(WeaponData)` |
| Damage | `IDamageable`, `HealthComponent`, `DamageInfo`, `Hitbox`, `DestructibleProp`, `ExplosiveBarrel` | `TakeDamage(DamageInfo)`, `OnDeath` event |
| Enemies | `EnemyBase` (FSM: Patrol/Alert/Attack/Dead), `EnemyData` (SO), `GruntEnemy`, `KnifeRusher`, `SniperEnemy`, `MortarEnemy`, `MgNest`, `Turret`, `ShieldElite`, `EnemySpawner` | Line-of-sight via `Physics2D.Raycast` |
| Bosses | `BossBase` (phases + PhaseTransition), `BossPhaseData` (SO), `LooterTruckBoss`, `HelicopterBoss`, `MechWarlordBoss` | `OnPhaseChanged`, `BossArena` trigger |
| Level | `LevelData` (SO), `ArenaLock` (Cinemachine confiner swap), `Checkpoint`, `LevelExit`, `PowHostage`, `ParallaxLayer`, `KillZone`, `FallingRock` | |
| Camera | `CameraRig` (CinemachineCamera + PositionComposer look-ahead + Confiner2D + ImpulseSource) | |
| UI | `HudController`, `MainMenuController`, `LevelSelectController`, `PauseMenuController`, `ResultsController`, `SettingsController`, `BossHealthBar` | UI Toolkit `UIDocument`, queries via `Q<Label>()` |
| Localization | `LanguageService` (switches `LocalizationSettings.SelectedLocale`), `LocalizedLabelBinder` | Persists choice in save |
| Save | `SaveSystem` (JSON in `Application.persistentDataPath`), `SaveData` | Unlocked levels, best scores/stars, settings |
| Audio | `AudioManager` (pooled SFX, music crossfade, AudioMixer groups Music/SFX/UI) | |
| Editor | `LevelBuilderTools` (tilemap layer setup), `AngkorHeroSetup` (one-click validation) | |

### AI-generated art list (pixel art, consistent palette, 16 PPU)
- **Player**: Khmer commando (red-checkered krama scarf, olive fatigues). Sprite sheets: idle, run, jump, fall, crouch, shoot ×8 directions (upper body), hurt, death.
- **Enemies**: grunt, knife rusher, sniper, mortar crew, MG gunner, shield elite, each with idle/run/shoot/death sheets.
- **Bosses**: armored truck, helicopter, mech walker plus warlord, each with phase variants.
- **Tiles**: forest ground/grass/mud, river/waterfall (animated), wooden bridge; sandstone temple blocks, roots-over-stone, naga balustrade, laterite steps.
- **Parallax backgrounds (3–4 layers per level)**: misty Kulen jungle and waterfall; Ta Prohm-style root-covered ruins; Angkor Wat five towers at sunset reflected in the moat.
- **Props/Pickups**: crates, explosive barrels, weapon crates, hostage (villager/archaeologist), lotus health pickup.
- **VFX**: muzzle flash, bullet impacts, explosions, shell casings, dust.
- **UI**: title logo (Khmer + English), weapon icons, heart/grenade icons, level thumbnails.
- **Audio (generated SFX)**: gunshots, explosions, jump, hurt, pickup, UI clicks; music loops with a traditional Khmer instrument feel (roneat, skor drums) for menu, forest, ruins, Angkor and boss.

### Khmer localization (sample string table "UI")
| Key | en | km |
|---|---|---|
| `menu.start` | START | ចាប់ផ្តើម |
| `menu.levelselect` | LEVEL SELECT | ជ្រើសវគ្គ |
| `menu.settings` | SETTINGS | ការកំណត់ |
| `menu.quit` | QUIT | ចាកចេញ |
| `hud.score` | SCORE | ពិន្ទុ |
| `hud.lives` | LIVES | ជីវិត |
| `hud.rescued` | RESCUED | បានជួយសង្គ្រោះ |
| `level.1` | Phnom Kulen Forest | ព្រៃភ្នំគូលេន |
| `level.2` | Temple Ruins | ប្រាសាទបាក់បែក |
| `level.3` | Angkor Wat | អង្គរវត្ត |
| `result.clear` | MISSION COMPLETE! | បេសកកម្មជោគជ័យ! |
| `gameover` | GAME OVER | ចប់ហ្គេម |

You should have a native Khmer speaker review all Khmer text before release.

---

# Implementation Steps

### Phase 0: Project conversion
1. **Commit safety point**: commit and push the current state to Git, so the tutorial is recoverable.
2. **Remove tutorial content**: delete `Assets/Tutorials/`, `Assets/Scenes/GetStarted_Scene.unity`, tutorial prefabs/scripts not reused (`Assets/SourceFiles/*` 3D starter assets, `Assets/UI/Regabait_HUD*`, `Remaining_Collectibles_UI`, `Assets/Prefabs`, `Assets/VFX`, `Assets/Audio` 3D prefabs). Remove the `com.unity.learn.iet-framework` package. *Dependency: 1.*
3. **Install packages** listed above. Resolve versions against 6000.7.1f1 and fix any compile errors. *Dependency: 2.*
4. **Rendering**: create `Renderer2D.asset` and `AngkorHero_URP.asset`, and assign them in Graphics and Quality settings for all quality levels. Add a Pixel Perfect Camera (480×270, 16 PPU). *Dependency: 3.*
5. **Project settings**: add Tags (`Enemy`, `Projectile`, `Pickup`, `Hostage`) and Layers (`Ground`, `OneWayPlatform`, `Player`, `Enemy`, `PlayerProjectile`, `EnemyProjectile`, `Hazard`, `Pickup`). Set up the Physics2D collision matrix. Enable the **UI Toolkit Advanced Text Generator**. *Dependency: 3.*
6. **Khmer font**: download **Noto Sans Khmer** (OFL) from Google Fonts / github.com/google/fonts into `Assets/AngkorHero/Fonts/`. If the automated download is blocked, you drop the .ttf in. Create a dynamic FontAsset and verify a Khmer test string renders with correct shaping in a test UIDocument. *Dependency: 5.*

### Phase 1: Core movement, FSM, camera (repo Phase 1)
7. `Scripts/Core`: `EventBus`, `StaticResetter` (domain-reload-safe), `GameConfig`, `GameManager`, `SceneLoader`; `Bootstrap.unity` with persistent managers.
8. `Scripts/FSM` + `RamboController` with all player states, `GroundChecker`, one-way platform drop-through. Input asset `AngkorHeroControls.inputactions` plus `PlayerInputReader`. *Dependency: 7.*
9. `CameraRig`: CinemachineCamera with Position Composer look-ahead, Confiner2D and Impulse. `Sandbox.unity` with a greybox tilemap. **Verify** movement feel in the Sandbox. *Dependency: 8.*

### Phase 2: Weapons and damage (repo Phase 2)
10. `IDamageable`/`HealthComponent`/`Hitbox`, player lives and respawn at `Checkpoint`. *Dependency: 8.*
11. `WeaponSystem` with 8-dir aiming, `WeaponData` SOs (Rifle default ∞, M60, RPG, Spread), `ProjectilePool`, `Grenade` (arc and explosion radius), `WeaponPickup`. *Dependency: 10.*

### Phase 3: Enemy AI and bosses (repo Phase 3)
12. `EnemyBase` FSM plus `EnemyData` SOs, then the 7 enemy types and `EnemySpawner` (activates near the camera). *Dependency: 11.*
13. `BossBase` with phase system and `BossArena`/`ArenaLock`, then the 3 bosses with telegraphed attacks. *Dependency: 12.*
14. `PowHostage` rescue: a shot frees them, they drop a reward, and the event updates the HUD. *Dependency: 12.*

### Phase 4: Art, tilemaps, levels (repo Phase 4)
15. **Generate art** (AI pixel art) per the asset list. Import with Point filter, no compression, 16 PPU. Slice sprite sheets and build animation clips and Animator controllers for the player, enemies and bosses. *Can start in parallel after Step 4.*
16. Rule Tiles and Animated Tiles (waterfall, river) per biome, plus `ParallaxLayer` backgrounds. *Dependency: 15.*
17. Build **Level 1 Kulen Forest** (~4 segments + truck boss), **Level 2 Temple Ruins** (~5 segments, barrels, falling rocks + helicopter boss) and **Level 3 Angkor Wat** (naga causeway, galleries, courtyard + mech boss). Each has 5 hidden/visible POWs, checkpoints and `LevelData` SO entries. *Dependency: 12–16.*
18. `DestructibleProp`, `ExplosiveBarrel`, and VFX pooling (muzzle flash, impacts, explosions, casings). *Dependency: 11, 15.*

### Phase 5: UI, localization, audio, save (repo Phase 5)
19. Localization: Locales `en` and `km`, String Tables `UI` and `Story`, `LanguageService`, and a Khmer USS theme (font, line-height, ATG enabled). *Dependency: 6.*
20. UI Toolkit screens: MainMenu, LevelSelect, HUD, BossHealthBar, Pause, Results, GameOver, Settings (incl. control rebinding). All labels are localized. *Dependency: 19, 10–14.*
21. `SaveSystem` (JSON): level unlocks, best score/stars, language, volumes. *Dependency: 20.*
22. `AudioManager` with an AudioMixer (Music/SFX/UI), generated SFX and music loops wired to gameplay events. *Dependency: 7, 15.*
23. Build settings: scene order Bootstrap → MainMenu → L1 → L2 → L3. Product name, icon and splash. *Dependency: 17, 20.*
24. Commit and push to GitHub `kovsuny300-rgb/Test_Game` (or to `rambo-game` if you prefer, which needs your confirmation). *Dependency: all.*

---

# Verification & Testing
- **Compile gate**: zero console errors after each phase.
- **Play Mode checks** (multi-frame tests, made safe for disabled domain reload):
  - Player: moves, jumps (variable height), coyote time works, crouches, drops through one-way platforms.
  - Weapons: bullets fire in all 8 directions; pool reuses instances (no unbounded instantiation); grenade explosion damages enemies within its radius.
  - Enemies: each type detects the player, attacks, takes damage and dies. Spawners activate only near the camera.
  - Bosses: phases trigger at their HP thresholds; the arena locks and unlocks; the level-complete flow fires.
  - Hostages: rescue count updates the HUD; the reward drops.
  - Save: completing L1 unlocks L2 after a restart; language persists.
- **Domain-reload edge case**: enter Play Mode twice in a row and confirm no duplicate event handlers, no stale singletons, and pools reset.
- **Khmer rendering**: screenshot each UI screen in Khmer and visually check stacked subscripts (e.g. "ស្រុក", "ប្រាសាទ") and coeng ordering; no tofu boxes.
- **Visual checks**: screenshots of each level's parallax at 1920×1080 and 1280×720; pixel-perfect (no shimmering) while scrolling.
- **Performance**: Profiler during the L3 boss on PC targets 60 fps with stable GC (no per-frame allocations from pooling).
- **Build**: Windows Standalone build launches into MainMenu, all 3 levels are playable start to finish, and a manual playthrough with keyboard and gamepad succeeds.
