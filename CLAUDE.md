# Strike Zone Delta

Browser FPS. `index.html` (1.6 MB) and `dist/` are generated: edit `src/`, run `./build.sh`, commit both. Search `src/`, never `index.html`.

- World renderer: hand-written WebGL 1 in `src/`. First-person guns and arms: a separate three.js canvas on top, in `prototype/class-viewmodel/`; read the CLAUDE.md there before any weapon, hand, sight or reload work.
- Several chats work on this repo at once (characters, weapons, maps). Fetch and merge `origin/main` before starting, and keep to your own files.
- Pushing a branch deploys a Vercel preview. `main` is the live game: push there only when Lachlan says to push it live.
- Leave `src/e1_viewmodel.js` and the sound alone. Graphics settings never change layout or gameplay.
- Tests: `node --test tests/viewmodel/probe.test.mjs`, `python3 tests/parity/parity.py`, `python3 tests/smoke/quickplay.py`.
