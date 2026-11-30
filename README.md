# WORM WARS — Phase 1: Gameplay Prototype

This is the Phase 1 gameplay build. It focuses on the playable game loop before the final realistic art pass.

## Included now
- 3D third-person arena prototype (Three.js)
- Keyboard + mouse controls
- iPad touch controls (virtual movement stick, drag-to-turn, fire and reload)
- Free-for-all and survival modes
- Four fruit arenas
- Six selectable worm color/skin presets
- Bot opponents with basic chase/strafe/shoot AI
- Four weapons with ammo, reload times, and weapon pickups
- Health, stamina, score, eliminations, kill feed, scoreboard, pause and match results

## Controls
WASD / arrows move · Mouse turns camera/aims · Left mouse or Space fires · Shift sprints · R reloads · E picks up nearby weapon · 1–4 selects weapons · ESC pauses.

Touch: left stick moves, drag on the right half of the screen to turn, FIRE shoots, ↻ reloads.

## Run locally
Use a local server; don't open `index.html` directly:
```bash
python3 -m http.server 8000
```
Open `http://localhost:8000`.

## Publish on GitHub Pages
Upload `index.html`, `style.css`, and `game.js` to the repository root. In Settings → Pages choose Deploy from a branch, `main`, `/ (root)`, then Save. Open the HTTPS Pages URL on your iPad.

## Current limitations / next phases
- The worm meshes and arena props are intentionally simple placeholders. Phase 3 is the realistic biological art pass with detailed segmented worm models, skin shaders, fruit interiors, grime, lighting, particles, and sound.
- Bot AI is a local prototype; difficulty tuning and better navigation are still needed.
- Multiplayer is Phase 2 and is not included in this build. GitHub Pages cannot host a real-time game server by itself; online matches need a separate WebSocket/backend host.
- This build has no persistent account progression, matchmaking, anti-cheat, or server-authoritative combat yet.
- Three.js is loaded from jsDelivr, so an internet connection is required.
