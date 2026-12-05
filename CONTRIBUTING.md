# Contributing to SPS DEVKIT

Thanks for helping! Bug reports, feature ideas, translations and pull requests are welcome.

## Ground rules

- Keep the resource **standalone**: no mandatory dependencies, no database, no framework requirement.
- Keep it **safe**: no networked spawning, no player manipulation, no economy/weapon features, no
  telemetry, no obfuscation. Anything privileged needs server-side authorisation.
- Keep it **light**: no permanent per-frame threads; loops only while a tool is active.
- Never use `innerHTML` or similar with data; build DOM with `h()` from `web/js/core/dom.js`.
- Do not claim performance numbers you have not measured.

## Workflow

1. Fork and create a branch: `feat/<topic>` or `fix/<topic>`.
2. Make your change. Follow the existing style: 4-space Lua, 2-space JS, single quotes, small modules.
3. If you add UI text, use `t('section.key', 'English text')` and run `node tools/extract-locale.mjs`.
4. Run the tests:

   ```sh
   npm ci --prefix tests
   npm test --prefix tests
   ```

5. Check the UI in the browser preview (`node tools/serve.mjs`, then open http://127.0.0.1:5179).
6. For gameplay changes, run the relevant part of the [manual checklist](docs/testing.md#manual-fivem-runtime-checklist).
7. Update `CHANGELOG.md` under *Unreleased* and open a pull request using the template.

## Commit messages

Use short imperative subjects, optionally prefixed: `feat: add sphere export to PolyZone`,
`fix: release focus when the panel closes`, `docs: ...`, `test: ...`.

## Translations

Copy `web/locales/en.json` to `web/locales/<code>.json` and `locales/en.lua` to `locales/<code>.lua`
(`Locales.<code> = {...}`), translate the values, add the Lua file to `fxmanifest.lua`, and open a PR.

## Code of conduct

Be respectful and constructive. Harassment is not tolerated in issues, PRs or the Discord.
