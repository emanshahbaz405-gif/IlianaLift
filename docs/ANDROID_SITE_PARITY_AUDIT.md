# IlianaLift Website ↔ Android APK Parity Audit

**Audit baseline:** `main` at `44239e21be6cccb45b10b2ad200ea77e2ae487ed`  
**Status:** Initial source/API inventory completed; functional parity is NOT yet certified.

## 1. Architecture verified from source

- Website and Android package use the same React application under `engineering-app/`.
- Android is a Capacitor WebView build of the Vite `dist/` output (`capacitor.config.ts`, `webDir: dist`).
- Production API base defaults to `https://api.ilianalift.ir`; production deploy workflow explicitly builds with this API base.
- Cloudflare Worker routes use D1 through the shared Worker binding. The APK does not have a separate application database.
- Native Android-specific behavior includes Google OAuth deep-link handoff (`ilianalift://auth/callback`) and native platform layout class.

## 2. Website/page and application view inventory

| Website/application area | React view or component | Authentication / role | API/data path | Initial status |
|---|---|---|---|---|
| Home | `HomePage` | Public | Mostly static content; navigation to design/workspace | Source found; device behavior untested |
| Services | `ServicesPage` | Public | Content page | Source found; device behavior untested |
| Products/equipment catalogue | `ProductsPage` | Public read; account required for quote request | `GET /api/equipment/prices`, `POST /api/equipment/quote-requests` | API path exists; live data parity untested |
| About | `AboutPage` | Public | Content page | Source found; device behavior untested |
| Contact/consultation | `ContactPage`, `ConsultationForm` | Public; no account required; phone OTP required | `POST /send-otp`, `POST /verify-otp`, `POST /api/consultations` | API paths exist; SMS and submission end-to-end untested |
| Sign-in/sign-up | `AuthPage`, `AuthProvider` | Public entry; customer/partner/admin roles | `/api/auth/signup`, `login`, `logout`, `me` | API paths exist; Android session persistence untested |
| Google sign-in | `AuthPage`, native deep-link handler | Public entry | `/api/auth/google/start`, callback, `/api/auth/google/native-exchange` | Native callback code exists; real device OAuth untested |
| Customer account | `AccountPage` | Signed-in user | `/api/auth/me`, `/api/account/privacy` | Partial source/API match; full account flows untested |
| Customer/partner dashboard | `DashboardPage`, `CommercialDashboard` | Signed-in; role-aware | Projects, quotations, orders, after-sales, messages | Source/API coverage needs endpoint-by-endpoint verification |
| Admin dashboard: users | `DashboardPage` section `admin-users` | Admin/owner | `GET /api/admin/users`, role update route | Section and route found; mobile navigation untested |
| Admin dashboard: consultations | `admin-consultations` | Admin/owner | `GET /api/admin/consultations`, status update | Section and routes found; live behavior untested |
| Admin dashboard: messages/email | `SupportInbox`, `AdminPublicMessages`, `AdminEmailPanel` | Admin/owner | `/api/admin/conversations`, `/api/admin/public-messages`, email test | Source/routes found; attachments/replies/email delivery untested |
| Admin dashboard: engineering projects | `AdminEngineeringProjects` | Admin/owner | `/api/admin/engineering-projects` and engineering project routes | Source/routes found; model viewer/device performance untested |
| Admin dashboard: equipment/prices | `EquipmentPricingAdmin`, `SmartPricingAdmin` | Owner-restricted API | `/api/admin/equipment/prices`, quote requests, pricing agent | Source/routes found; writes and image display untested |
| Admin dashboard: partners | `PartnerWorkflowPanel` | Admin/owner | `/api/admin/partners`, project assignments | Source/routes found; role/assignment enforcement needs full tests |
| Admin dashboard: commercial operations | `CommercialDashboard`, `InvoiceDashboard` | Admin/owner or customer according to action | inquiries, quotations, orders, invoices, after-sales | Source/routes found; full document lifecycle untested |
| New project / elevator design | `NewProjectPage`, `DesignerPage` | Signed-in; partner restrictions | `/api/projects`, engineering project APIs | Source/routes found; save/reopen round-trip untested |
| CAD workspace / advanced workbench | `CadWorkspacePage`, `AdvancedCadWorkbench` | Signed-in | Engineering project persistence and local CAD engine | UI/source found; Android memory/performance/export untested |
| Partner registration | `PartnerRegisterPage` | Public or existing signed-in account | `POST /api/partners/register` | API route found; approval-to-login flow untested |

## 3. Seven admin shortcuts

The current `DashboardPage.tsx` contains seven shortcut buttons and matching targets:
- `admin-users`
- `admin-consultations`
- `admin-messages`
- `admin-engineering`
- `admin-equipment`
- `admin-partners`
- `admin-commercial`

The buttons open the corresponding `<details>` element and call `scrollIntoView`; they do not intentionally navigate to the home view. This is source-level evidence only. The reported return-to-home behavior still requires reproduction on the installed APK, including checking whether the admin view is being remounted or the Android WebView is restoring scroll unexpectedly.

## 4. Initial risks and gaps

1. **Admin shortcut target lifecycle — fixed in source, validation pending.** Four admin targets (engineering, equipment, partners, commercial) were conditionally mounted only after the projects API completed successfully, while their shortcut buttons were visible earlier. A failed or slow projects request therefore left visible shortcuts pointing to missing DOM targets. Commit `1c097868a01e84c24a4d1d6611c9fda63d281e5f` removes this unnecessary dependency; each panel now remains mounted and loads its own data. CI/device validation is pending.
2. **No complete functional parity proof exists.** CI/build success verifies compilation and configured tests, not the end-to-end behavior of every website feature inside Android WebView.
3. **Native authentication needs device validation.** Cookie/session behavior, Google external-browser handoff, deep-link cold start, and post-login role routing must be tested on a physical Android device.
4. **Mobile admin navigation needs reproduction.** Seven target IDs exist and the current handlers open/scroll to them, but the reported defect cannot be closed from source inspection alone.
5. **Shared React code does not guarantee shared live data.** Every API request must be checked for correct credentials, role authorization, response shape, loading/error handling, and D1 persistence.
6. **Large engineering/CAD views need Android profiling.** Three.js/OCCT loading, file import/export, memory pressure, and orientation/viewport behavior are not covered by ordinary CI.
7. **Public consultation requires SMS verification.** The form does not require account registration, but it does require phone OTP before submission; SMS provider delivery must be tested.
8. **Invoices and quotations are separate workflows.** Verify that both use the same customer identity/history, allow standalone customer names where intended, and that PDF/print/share outputs work in Android.

## 5. Required completion gates

- [ ] Compare every visible website navigation destination with its APK destination.
- [ ] Enumerate all client API calls and match them to Worker routes/methods.
- [ ] Verify authorization for customer, partner, admin, and owner roles.
- [ ] Verify live D1 read/write round trips for each data workflow.
- [ ] Verify errors, empty states, retries, loading states, and offline behavior.
- [ ] Verify admin shortcut behavior on Android, including back navigation.
- [ ] Verify Google/password login and session persistence on device.
- [ ] Verify invoice/quotation print, PDF, HTML/XLSX/CSV and share flows on device.
- [ ] Verify CAD/model performance and project persistence on device.
- [ ] Verify signed APK certificate fingerprint matches the established release certificate.
- [ ] Record device model, Android version, APK artifact/run, and test evidence.
- [ ] Only then mark parity as complete.

## 6. Scope and safety

- Work remains on `main`; no parallel branch is created.
- Do not change Android package ID, release keystore, signing passwords, Google OAuth client IDs, callback URLs, D1 database identity, or production secrets as part of parity work.
- Do not claim full parity based only on successful build/CI.
- Any D1 schema change must be justified by an identified missing capability and reviewed before production migration.


## 7. Follow-up audit — 2026-12-20

**Source baseline reviewed:** `main` at `afe0f0b53c41d85c63a48f984f8e1f2aa065d29b`.  
**Scope:** static UI-to-Worker endpoint/method comparison, role enforcement, support/commercial workflows, engineering persistence, and native OAuth source review. This is not a physical-device certification.

### 7.1 UI API ↔ Worker route/method comparison

The following endpoint families were matched against the current Worker route handlers. Dynamic IDs are represented as `:id`.

| UI feature | UI request methods and paths | Worker match |
|---|---|---|
| Session and password auth | GET `/api/auth/me`; POST `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout` | Matched |
| Google OAuth | GET `/api/auth/google/start`, `/api/auth/google/callback`; POST `/api/auth/google/native-exchange` | Matched |
| Public consultation | POST `/send-otp`, `/verify-otp`, `/api/consultations`; GET `/api/admin/consultations`; POST `/api/admin/consultations/:id/status` | Matched |
| Public contact messages | POST `/api/public-messages`; admin GET `/api/admin/public-messages` and `/:id`; admin POST `/:id/replies` and `/:id/status` | Matched |
| Account privacy and user lookup | POST `/api/account/privacy`; GET `/api/users/search` | Matched |
| Support inbox | GET/POST `/api/messages`; GET `/api/messages/:id`; POST `/api/messages/:id/replies`; GET `/api/messages/:conversationId/quotations/:quotationId` | Matched |
| Admin support inbox | GET/POST `/api/admin/conversations`; GET `/api/admin/conversations/:id`; POST `/api/admin/conversations/:id/replies` and `/:id/settings` | Matched |
| Equipment catalogue and quote requests | GET `/api/equipment/prices`; GET/POST `/api/equipment/quote-requests`; owner GET `/api/admin/equipment/quote-requests`; owner GET/POST/PUT `/api/admin/equipment/prices` | Matched |
| Partner applications and assignments | POST `/api/partners/register`; owner GET `/api/admin/partners`, `/api/admin/project-assignments`; owner POST `/api/admin/partners/:id/status`, `/api/admin/projects/:id/assignments`; owner DELETE `/api/admin/projects/:id/assignments/:partnerId` | Matched |
| Legacy project workflow | GET/POST `/api/projects`; GET/PUT/DELETE `/api/projects/:id` | Matched; authorization defect found and fixed (see 7.2) |
| Engineering snapshots | GET/POST `/api/engineering-projects`; GET/PUT/DELETE `/api/engineering-projects/:id`; GET `/api/engineering-projects/:id/versions` and `/:revision`; owner GET `/api/admin/engineering-projects` and `/:id` | Matched |
| Price inquiries, quotations and orders | GET/POST `/api/price-inquiries`; GET `/api/quotations`, `/api/orders`; POST `/api/quotations/:id/accept` or `/reject`; owner GET `/api/admin/price-inquiries`, `/api/admin/orders`; owner POST inquiry status/quotation, standalone quotation and order status | Matched |
| After-sales services | GET/POST `/api/after-sales-services`; owner GET `/api/admin/after-sales-services`; owner POST `/api/admin/after-sales-services/:id/status` | Matched |
| Final invoices | GET `/api/invoices`; owner POST `/api/admin/invoices`; owner POST `/api/admin/invoices/:id/payment` | Matched |
| Admin pricing agent | Owner GET `/api/admin/pricing`, `/sources`, `/items`, `/observations`; owner POST `/run`, `/sources`, `/items`, `/observations/:id/review`; owner PUT `/sources` | Matched |
| User and role administration | Owner GET `/api/admin/users`, `/api/admin/customers`; owner POST `/api/admin/users/:id/role` | Matched |

“Matched” means the client path and HTTP method have a corresponding Worker handler in source. It does not prove that the production database, third-party SMS/email provider, or every response-state UI was exercised end-to-end.

### 7.2 Authorization findings and source corrections

The Worker distinguishes the configured owner from ordinary `admin` users through `is_owner`. The current profile response exposes this flag. Owner-only operations include user/role administration, consultations, public-message administration, pricing, partner approval/assignment, cross-customer engineering-project viewing, commercial administration, and invoice issuance/payment management.

Two UI/API permission mismatches were corrected:

1. **Owner-only panels were visible to every admin.** The dashboard previously rendered all seven shortcuts and owner-only panels whenever `isAdmin` was true, even though their Worker endpoints return 403 to a non-owner admin. The dashboard now uses `profile.is_owner` for owner-only panels and the seven owner shortcuts. The shared support inbox remains available to ordinary admins; the owner-only email test, public-message inbox, and customer-directory compose flow are gated to the owner.
2. **Support inbox customer-directory call.** The admin inbox previously called owner-only `GET /api/admin/customers` for every admin. It now fetches that directory and shows “new message to customer” only when `canCompose` is enabled for the owner. Ordinary admins can still review and reply to assigned/admin conversations without triggering that forbidden request.

A Worker authorization defect was also fixed:

3. **Legacy project route treated every admin as owner.** The `/api/projects/:id` GET/PUT/DELETE access SQL previously passed the string `admin` for any account with role `admin`, even when `is_owner` was false. It now grants global project access only when `is_owner` is true; a non-owner admin no longer gets cross-customer access through the legacy route. A regression test covers non-owner admin GET/PUT/DELETE denial and confirms the configured owner can still read the project.

Relevant commits:
- Dashboard owner-only navigation and panels: `b2a2d491f4fbe36ce39252a533a95b2b781e22b4`
- Support inbox owner-only compose gate: `672bb524c8ef9b990c49aa3eee8e579b3c36e88d`
- Dashboard passes the owner compose permission: `79c020e67b14110148d4783e90294d51534780a5`
- Worker legacy project authorization fix: `2bd6389c4c521ca929d7ed8bd03397df5caa81e8`
- Regression test and assertion: `cdaaf8b75c0e0fd58abfc76f5f87fe102c5a6cf7`, `afe0f0b53c41d85c63a48f984f8e1f2aa065d29b`

### 7.3 Workflow lifecycle findings

- Password signup/login tests cover normalized mobile login, scrypt password hashes, secure HttpOnly session cookies, wrong-password rejection, session lookup, origin validation, and legacy hash upgrade.
- RBAC tests cover customer denial for administrative user listings, role assignment, last-admin protection, self-role-change protection, and owner-only email test.
- Commercial tests cover customer price inquiry, partner denial, owner quote creation, customer acceptance, order creation, duplicate acceptance rejection, and customer ownership of after-sales requests.
- Engineering snapshot tests cover owner-only cross-customer admin viewing, customer ownership, full CAD document restore, immutable revisions, stale-write conflict, and corrupted snapshot rejection.
- The legacy project regression test added in this audit covers the previously missing non-owner-admin authorization case.

### 7.4 Workflow and deployment evidence

The earlier APK run `50583039952` failed during Gradle dependency resolution because Maven Central returned HTTP 429 rate-limit responses for multiple artifacts. The Vite build and Capacitor sync had succeeded; the failure was at Android Gradle dependency download, not a reported TypeScript/Vite compile error. No APK artifact was uploaded by that run.

The dashboard source updates triggered a new Android workflow; its current run must be checked before declaring an APK build successful. Worker changes also require checking the corresponding production deployment run. A successful CI or deployment is not a substitute for device-level verification.

### 7.5 Still unverified — physical Android and live integrations

- [ ] Password login, logout, session restoration after app force-close/relaunch, and expiry on a physical Android device.
- [ ] Google OAuth external-browser handoff, cold-start deep link, one-time ticket exchange, cookie/session restoration, and role-based landing page on Android.
- [ ] All seven owner shortcuts open the intended target on the installed APK; verify scroll position, expand/collapse, back navigation, and behavior during API loading/error.
- [ ] Customer, approved partner, non-owner admin, and owner test accounts exercise the exact allowed/denied actions against the deployed Worker.
- [ ] Consultation SMS delivery and verification with the configured provider.
- [ ] Message creation, reply, quote/quote-request/part attachments, attachment snapshots, and email delivery/failure handling.
- [ ] Quote issue, customer accept/reject, order creation, and duplicate action handling against production-like D1 data.
- [ ] Standalone and registered-customer invoice issue, payment updates, print/PDF/share/XLSX/CSV output on Android.
- [ ] Engineering project create/save/reopen/version restore across website and APK using the same account and D1 database.
- [ ] Record Android device model, Android version, APK artifact and signing certificate fingerprint, screenshots, and observed results.

**Current conclusion:** static route/method parity and the identified source-level permission defects have been addressed for the audited endpoint families. Full functional parity remains uncertified until the current APK build, live integration checks, and physical-device tests pass.
