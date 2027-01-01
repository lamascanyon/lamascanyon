# Contributing to LamasCanyon

Contributions, bug reports, translations, and feature ideas are always welcome!

## Development Setup

```bash
git clone https://github.com/lamascanyon/lamascanyon.git
cd lamascanyon
npm install
npm run dev
```

## Before Opening a Pull Request

1. Run `npm run typecheck` and `npm run build` to verify zero TypeScript/Vite errors.
2. Keep changes focused and well-documented.
3. For Windows DWM Replica changes (`electron/native/LamasCanyonReplica.cs`), test compilation with `csc.exe`.
