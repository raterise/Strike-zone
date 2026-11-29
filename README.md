# Strike Zone

A browser first-person shooter set in a ruined, post-apocalyptic city.

Current build: **Free for All** against bots (Hardpoint and Search & Destroy coming next, then online play).

The game ships as a single `index.html`, so any static host (Vercel, GitHub Pages) can serve it.
`index.html` is built from the files in `src/` by `./build.sh` (it joins them in order). Edit `src/`, run `./build.sh`,
and commit both; `./build.sh --check` fails if `index.html` no longer matches `src/`.

Development tooling is not deployed (see `.vercelignore`): `tools/bench` (performance baseline), `tests/parity`
(gameplay parity fixtures) and `tests/smoke` (Quick Play smoke test).
