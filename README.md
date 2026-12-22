# Test_Game — Regabait (Unity 6 & C#)

Unity **6000.7.1f1** + **C#** platformer featuring a classic Mario-style HUD (`RegabaitHUD.cs`), star pickups (`Pickup.cs`), instant out-of-bounds respawn (`RespawnPlayer.cs`), and an automated **GitHub Pages** site ready to host Unity WebGL builds.

## GitHub Pages

- **Expected Site URL:** https://kovsuny300-rgb.github.io/Test_Game/
- **Source Folder:** `docs/` (`docs/index.html`, `docs/styles.css`, `docs/app.js`)
- **Auto-Deploy Workflow:** `.github/workflows/pages.yml` (deploys automatically on pushes to `main`)

> **Note:** On GitHub Free plans, GitHub Pages requires the repository to be **Public** (Settings → General → Danger Zone → Change repository visibility). GitHub Pro/Team plans support Pages on private repositories.

## Hosting Your Unity WebGL Build on GitHub Pages

1. In Unity (`6000.7.1f1`), open **File → Build Profiles → Web** and add `Assets/Scenes/GetStarted_Scene.unity`.
2. In **Player Settings → Publishing Settings**, enable **Decompression Fallback**.
3. Export the build into **`docs/game/`** (so `docs/game/index.html` and `docs/game/Build/` are created), then commit and push to `main`.

The GitHub Pages site automatically detects `docs/game/index.html` and displays a **Launch WebGL Game** button with fullscreen support.
