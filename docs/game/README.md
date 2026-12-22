# Unity WebGL Build Output (`docs/game/`)

Export your Unity 6 WebGL build directly into this folder so the GitHub Pages site (`docs/index.html`) automatically detects and embeds it.

## Export Steps (Unity 6000.7.1f1)

1. Open **File → Build Profiles → Web** (switch platform to Web if needed).
2. Add `Assets/Scenes/GetStarted_Scene.unity` to the Scene List.
3. Open **Player Settings → Publishing Settings** and enable **Decompression Fallback** (required for GitHub Pages static hosting when using Gzip or Brotli compression).
4. Click **Build** and select this `docs/game/` folder so Unity generates:
   - `docs/game/index.html`
   - `docs/game/Build/`
   - `docs/game/TemplateData/`
5. Commit and push to `main`. GitHub Actions will automatically deploy the playable build to GitHub Pages.
