# Protecting the main branch

The connected GitHub integration can inspect repository code and CI status, but it does not expose the repository administration action needed to create or edit branch protection. The current branch API reports `main` as unprotected. Apply this rule from the repository owner account:

1. Open **Settings → Rules → Rulesets** (or **Settings → Branches → Add branch protection rule**).
2. Target branch pattern: `main`.
3. Require a pull request before merging. If this is a single-maintainer repository, do not require an unavailable second approval; use an approval requirement only when a separate reviewer is available.
4. Require these status checks:
   - `IlianaLift CI`
   - `IlianaLift project core quality`
   - `OCCT WebAssembly integration`
   - `OCCT exact contact smoke test`
5. Require branches to be up to date before merging.
6. Require conversation resolution before merging.
7. Block force pushes and branch deletion.
8. Save the ruleset and verify the branch page reports `main` as protected.

Until this is configured in GitHub Settings, direct commits to `main` remain possible and will trigger the configured workflows. Repository commits do not themselves create branch protection.
