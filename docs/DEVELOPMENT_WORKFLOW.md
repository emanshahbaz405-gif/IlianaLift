# Development Workflow

## Source of truth

- The canonical repository is `emanshahbaz405-gif/IlianaLift` (current GitHub owner: `emanshahbaz405-gif`).
- The canonical development branch is `main`.
- GitHub is the authoritative source for application code, architecture, documentation, and reviewed changes.
- Do not create parallel repositories or long-lived development branches for this project unless the owner explicitly changes this policy.

## Floot's role

Floot is a supporting environment, not the primary place for routine development.

Use Floot only when a task specifically needs one or more of the following:
- Previewing or interacting with the hosted application.
- Verifying Floot-specific runtime behavior.
- Managing Floot-hosted authentication, database resources, or server endpoints.
- Performing a deployment or platform operation that cannot be completed from the repository alone.

Do not spend Floot build actions on routine source reading, code editing, or documentation updates that can be performed directly in GitHub.

## Change and synchronization policy

1. Inspect the current GitHub `main` state before editing.
2. Make code and documentation changes in GitHub first.
3. Keep changes focused and commit them to `main`, preserving the existing history.
4. Floot does not automatically become synchronized just because GitHub changes. When Floot runtime or preview must reflect a GitHub change, deliberately transfer/deploy the relevant commit to Floot and verify the resulting revision.
5. Never independently edit the same files in Floot and GitHub. If a necessary Floot-only hotfix is made, immediately reconcile it back into GitHub before further development.
6. Treat database schema changes separately from source-code synchronization. Record migrations in the repository, and do not replay already-applied migrations blindly.

## Validation and release safeguards

- Do not run tests, builds, browser automation, or security scans unless the project owner explicitly authorizes them.
- Static inspection and type checking may be used when appropriate, but report exactly what was and was not checked.
- A successful GitHub commit does not prove that the Floot runtime or production deployment has been updated.
- Do not publish to production, change DNS/domains, or perform destructive data operations without explicit approval.
- Never describe an unverified runtime behavior as tested or working.

## Project structure

- `floot-app/` contains the Floot application source snapshot and related platform integration files.
- `engineering-app/` contains the imported legacy engineering application being progressively consolidated into the active application.
- New development should target the canonical active application architecture and avoid reintroducing obsolete parallel implementations.
