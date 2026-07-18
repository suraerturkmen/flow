# Flow

A focused typing practice app scaffolded with Vite, React, and TypeScript.

## Stack

- **Vite** + **React 19** + **TypeScript** (strict)
- **Vitest** + Testing Library + jsdom
- Path alias: `@/*` → `src/*`
- Global CSS with design tokens (no CSS Modules)
- Self-hosted **JetBrains Mono** via `@fontsource`

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start dev server |
| `pnpm build` | Typecheck + production build |
| `pnpm preview` | Preview production build |
| `pnpm test` | Run unit tests once |
| `pnpm test:watch` | Run tests in watch mode |
| `pnpm test:coverage` | Run tests with coverage |
| `pnpm lint` | ESLint |

## Getting started

```bash
pnpm install
pnpm dev
```

## Project layout

```
src/
  App.tsx           # App shell (header / main / footer)
  main.tsx          # Entry + debug stub
  debug.ts          # ?debug=1 / localStorage flow_debug
  styles/
    tokens.css      # Dark theme design tokens
    global.css      # Global styles (no CSS Modules)
  test/
    setup.ts        # Vitest setup
```

## Debug mode

Enable a simple debug flag (console info only; no keystroke logging):

- Query: `?debug=1`
- Or set `localStorage.flow_debug` to any value

## Version

App version is injected at build time as `import.meta.env.VITE_APP_VERSION`
from `package.json` and shown in the footer.
