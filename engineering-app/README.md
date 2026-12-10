# IlianaLift Engineering App

This folder contains the independent React + TypeScript engineering application imported from the former `ElevatorDesign` repository.

## Contents
- `src/`: authentication UI, dashboard, designer, catalog and calculation modules.
- `public/`: app manifest, icon and service worker.
- `supabase/migrations/`: database migration files from the source repository.
- `package.json` and `package-lock.json`: isolated dependencies and scripts.

## Local development
Run commands from this directory:
- `npm install`
- `npm run dev`
- `npm run typecheck`
- `npm run build`

## Backend configuration required
The app expects `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. No Supabase project, credentials, or production backend were provisioned during this import. Do not reuse Third Eye Supabase projects. Configure a dedicated IlianaLift backend before enabling registration, sign-in, or project persistence.

The SQL files are imported migrations only; they have not been applied to any database.

## Engineering safety
The calculation engine labels results as conceptual estimates and lists assumptions and limitations. Do not treat its outputs as approved construction, installation, or code-compliance documents without independent engineering validation.

## Merge notes
Imported from `emanshahbaz405-gif/ElevatorDesign` into `emanshahbaz405-gif/IlianaLift/engineering-app`. The source repository remains unchanged. The empty `elevator-design-` repository contributed no files. No runtime, build, typecheck, security or database tests were run as part of this import.
