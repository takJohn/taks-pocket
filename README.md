# Tak's Pocket — ModRetro & Game Boy Color Website

**Play live:** [https://takjohn.github.io/taks-pocket/](https://takjohn.github.io/taks-pocket/)

A charming, zero-build static website for hosting and playing your own **Game Boy Color (`.gbc`) / Game Boy (`.gb`)** homebrew games made for the **ModRetro Chromatic** directly in the browser via GitHub Pages.

## Features
- **Cover-First Cartridge Shelf**: Visitors browse your games by box art cover and filter by genre.
- **Built-in Game Boy Color Emulator**: Powered by [EmulatorJS](https://emulatorjs.org/) (`gambatte` RetroArch core for high GBC accuracy, audio, save states, `.sav` import/export, shaders, fast-forward, and in-screen key remapping).
- **ModRetro Chromatic Handheld Shell**: Interactive on-screen D-Pad, A/B, Start/Select buttons, switchable Chromatic shell colorways (*Volt, Inferno, Wave, Bubblegum, Leaf, Midnight*), and a toggleable IPS pixel grid.
- **Game Booklet**: Displays each game's description, developer notes, custom control guide, keyboard/gamepad legend, and a `.gbc` download button for real ModRetro hardware.
- **Keyboard, Touch & Gamepad Support**: Play with Arrow Keys + Z/X (remappable via EmulatorJS settings), touch/click the handheld buttons, or plug in a USB/Bluetooth controller.
- **Local ROM Tester**: Click **Load .GBC** in the header to test any local `.gb` or `.gbc` build without committing it first.
- **GitHub Pages Ready**: 100% static HTML/CSS/JS with relative paths and `.nojekyll`.

---

## How to Add Your Own Games

1. **Drop your ROM** into the `roms/` folder (e.g. `roms/my-awesome-game.gbc`).
2. **Drop your cover art** into the `covers/` folder (`600×600` or `800×800` square `.png`, `.jpg`, `.webp`, or `.svg`, e.g. `covers/my-awesome-game.png`).
3. **Drop gameplay screenshots** into `screenshots/` (Game Boy Color `10:9` ratio — e.g. `160×144`, `320×288`, or `480×432` `.png`). These auto-cycle inside the hover preview popup on the shelf and appear in the Game Booklet!
4. **Add an entry** to `games.json`:

```json
{
  "id": "my-awesome-game",
  "title": "My Awesome Game",
  "tagline": "A short one-line hook for the shelf",
  "year": "2026",
  "genre": "Platformer",
  "shell": "inferno",
  "cover": "./covers/my-awesome-game.png",
  "screenshots": [
    "./screenshots/my-awesome-game-1.png",
    "./screenshots/my-awesome-game-2.png"
  ],
  "rom": "./roms/my-awesome-game.gbc",
  "description": "Tell players what your game is about!",
  "notes": "Optional tips, credits, or ModRetro Chromatic notes.",
  "controls": [
    { "button": "D-Pad", "action": "Move" },
    { "button": "A", "action": "Jump" },
    { "button": "B", "action": "Attack / Dash" },
    { "button": "START", "action": "Pause" },
    { "button": "SELECT", "action": "Map" }
  ]
}
```

Available `"shell"` colorways: `"volt"`, `"inferno"`, `"wave"`, `"bubblegum"`, `"leaf"`, `"midnight"`.

---

## How to Publish to GitHub Pages

1. Create a new repository on GitHub (for example, `taks-pocket`).
2. Push this folder to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Launch Tak's Pocket"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
3. On GitHub, go to **Settings → Pages**.
4. Under **Build and deployment → Source**, choose **Deploy from a branch**.
5. Select **`main`** and **`/ (root)`**, then click **Save**.
6. Your site will be live in ~1 minute at `https://<your-username>.github.io/<your-repo>/`!

---

## Local Preview

Because browsers restrict `fetch('./games.json')` on `file://` URLs, run a quick local static server when testing on your computer:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.
