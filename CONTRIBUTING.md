# Contributing to Nebulix

Thanks for your interest in Nebulix. Bug reports, ideas, documentation fixes, translations,
astronomy corrections and code are all welcome.

By taking part you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to help

- **Star the repository** and share the [live demo](https://formanullah-git.github.io/nebulix/).
- **Report a bug** with the [bug report form](../../issues/new/choose).
- **Suggest a feature** with the [feature request form](../../issues/new/choose) or start a thread in
  [Discussions](../../discussions).
- **Improve accuracy**: if a number, position or description is wrong, open an issue with a source.
- **Translate**: UI strings live in `src/i18n/`.
- **Send a pull request** (see below).

## Development setup

Requirements: Node.js 22 or newer and npm.

```bash
git clone https://github.com/formanullah-git/nebulix.git
cd nebulix
npm ci
npm run dev        # http://localhost:5173
```

Useful commands:

| Command | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run typecheck` | Type-check with TypeScript |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `node scripts/verify-data.cjs` | Check astronomical data against reference values |
| `npm run build:sky` | Regenerate star and constellation data |

## Pull request workflow

1. Fork the repository and create a branch from `main`
   (`feature/short-description` or `fix/short-description`).
2. Make your change. Keep each pull request focused on one thing.
3. Run `npm run build` and make sure it passes. Test the change in the browser, including a
   narrow (phone-size) window if you touched the UI.
4. Commit with a clear message, for example `Fix Moon phase at midnight UTC`.
5. Open a pull request and fill in the template. Link the issue it closes, if any.

A maintainer will review it. Small, well-explained changes are merged fastest.

## Guidelines

- **TypeScript** with strict types; avoid `any`.
- **Performance matters**: this runs on phones. Avoid per-frame allocations in render loops, and
  release geometry and textures when leaving a scale.
- **Accessibility**: keep keyboard access, focus order and reduced-motion behaviour working.
- **Accuracy**: astronomy changes should cite a source (NASA, JPL, IAU, a catalogue or paper).
- **Assets and data**: only add images, fonts or data you have the right to redistribute, and list
  them in [CREDITS.md](CREDITS.md).
- Do not commit secrets, API keys or personal data.

## Licensing of contributions

Nebulix is released under the [MIT License](LICENSE). By submitting a contribution you agree that it
is provided under the same license.

## Questions

Ask in [Discussions](../../discussions). For security problems, follow [SECURITY.md](SECURITY.md)
instead of opening a public issue.
