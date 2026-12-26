# BlockBlaster

A Block Blast–style block puzzle game built with React and Vite. It is designed mobile-first and also works with a mouse on desktop.

Play online at <https://peeedge.github.io/BlockBlaster/>.

## How to play

- Drag one of the three pieces from the tray onto the 8×8 board.
- Fill a whole **row or column** to clear it. Clearing several lines at once scores much more.
- When all three pieces are placed, a new set of three is dealt.
- Keep clearing lines on consecutive turns to build a **combo**. The combo multiplies your line points and survives up to 2 placements without a clear; the 3rd placement in a row without a clear resets it.
- Empty the whole board for a **Perfect Clear** bonus.
- The game ends when none of the remaining pieces fit anywhere ("No more space!").

Pieces are not rotatable, just like the original. Pieces that cannot fit on the current board are greyed out.

### Scoring

| Event | Points |
| --- | --- |
| Placing a piece | 1 per block |
| Clearing `L` lines in one move | `80 × L × (L + 1) / 2` × combo |
| Perfect Clear (board emptied) | +300 |

Your best score, the game in progress, and the mute setting are saved in the browser (`localStorage`), so refreshing the page does not lose your game.

## Requirements

- [Node.js](https://nodejs.org) **20.19+** (22 LTS recommended), which includes npm
- Windows for the `.bat` scripts. On macOS/Linux, use the npm commands below.

## Quick start (Windows)

Double-click **`start.bat`** (or run it from a terminal):

1. Checks that Node.js and npm are installed.
2. Runs `npm install` the first time (when `node_modules` is missing).
3. Starts the Vite dev server in a minimized window titled **"BlockBlaster Server"** on port **5173**, logging to `blockblaster.log`.
4. Waits until the server is listening, then opens <http://localhost:5173> in your default browser.

If the server is already running, `start.bat` just opens the browser.

To shut it down, double-click **`stop.bat`**. It kills the process listening on port 5173 (and its child processes) and closes the "BlockBlaster Server" window.

## Manual start (any OS)

```bash
npm install       # first time only
npm run dev       # http://localhost:5173
```

Stop it with `Ctrl+C`.

Other scripts:

```bash
npm test          # run the game-logic unit tests (Vitest)
npm run build     # production build into dist/
npm run preview   # serve the production build on http://localhost:4173
```

## Deploying to GitHub Pages

The workflow in `.github/workflows/deploy-pages.yml` tests, builds, and deploys
the game whenever `main` is pushed.

1. Push this repository to `https://github.com/peeedge/BlockBlaster`.
2. In the GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.
4. Open the **Actions** tab and wait for **Deploy to GitHub Pages** to finish.

The deployed game will be available at
<https://peeedge.github.io/BlockBlaster/>. Future pushes to `main` redeploy it
automatically.

## Playing on your phone

The dev server listens on your local network. After starting it, look in `blockblaster.log` (or the `npm run dev` output) for the **Network** URL, e.g. `http://192.168.1.20:5173`, and open it on a phone connected to the same Wi-Fi. On touch screens the dragged piece is lifted above your finger so you can see where it will land. Windows Firewall may ask you to allow Node.js the first time.

## Troubleshooting

- **"Port 5173 is already in use"**: run `stop.bat`, or close whatever else is using the port. The port is fixed (`strictPort`) so the scripts always know where to find the server.
- **Server did not start**: `start.bat` prints `blockblaster.log` when startup fails. Deleting `node_modules` and running `start.bat` again forces a clean install.
- **Reset best score / saved game**: clear the site data for `localhost:5173` in your browser.

## Project structure

```
index.html              App shell (mobile viewport settings)
start.bat / stop.bat    Windows bootstrap scripts
vite.config.js          Dev server config (port 5173, LAN access)
.github/workflows/      GitHub Pages deployment workflow
src/
  main.jsx              React entry point
  App.jsx               Game screen, drag-and-drop, effects, game-over modal
  styles.css            Visual style and animations
  components/
    Board.jsx           8×8 grid with drop preview and clear animation
    PieceView.jsx       Renders a piece from its cell list
  hooks/useCountUp.js   Animated score counter
  game/
    shapes.js           Piece families, orientations, weighted random pieces
    logic.js            Pure game rules: placement, clears, scoring, combos, dealing
    logic.test.js       Unit tests for the rules
    sound.js            WebAudio sound effects and vibration
    storage.js          localStorage persistence
```
