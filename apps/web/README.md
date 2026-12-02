# Todo Web

This is the React web workspace in the pnpm monorepo. Its folder structure is a
scaffold; application features are not implemented yet.

Dependencies are declared in `package.json` but have not been installed. After
the workspace dependency setup is approved, run `pnpm install` at the repository
root and start this app with `pnpm --filter @todo/web dev`.

Use `.env.local` for local Vite variables. Only variables prefixed with `VITE_`
are exposed to browser code; never place secrets in frontend environment files.
