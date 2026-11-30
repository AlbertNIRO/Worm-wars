# WORM WARS: FRUIT FRENZY

A browser-based 3D third-person arena prototype. Built with Three.js, keyboard/mouse controls, touch controls, bot opponents, four fruit arenas, six worm skins, weapon pickups, a scoreboard, and an optional WebSocket room relay.

## Play locally
Because the game uses JavaScript modules, open it through a local web server (not by double-clicking `index.html`).

### Quick option
```bash
python3 -m http.server 8000
```
Then open http://localhost:8000

### GitHub Pages
1. Upload `index.html`, `style.css`, and `game.js` to the root of your repository.
2. Commit and push.
3. On GitHub, open **Settings → Pages**.
4. Choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
5. Open the published Pages URL. Use HTTPS on iPad.

## Controls
- WASD / arrow keys: move
- Mouse: rotate camera / aim
- Left mouse button or Space: fire
- Shift: sprint
- E: pick up nearby weapon
- 1 / 2 / 3: select weapon
- Escape: pause
- Touch: left virtual stick to move, drag right side to turn, FIRE button to shoot

## Optional online rooms
GitHub Pages is static hosting; it cannot run the Node relay itself. To enable the simple online position relay:
1. Deploy this repository's `server.js` and `package.json` to a Node host that supports WebSockets.
2. Run `npm install && npm start`.
3. In the game, enter the same room code and provide the relay's `wss://...` address.

The relay currently synchronizes player positions and names only. It is an early prototype, not a production matchmaking, anti-cheat, or authoritative combat server. Bots and combat run locally on each browser.

## Notes
- Three.js is loaded from jsDelivr, so an internet connection is required.
- The prototype uses stylized gross-out fruit-cave materials and slime/seed projectiles rather than realistic weapon replicas or graphic injury.
- Change colors, bot names, weapon stats, arenas, and skins near the top of `game.js`.
