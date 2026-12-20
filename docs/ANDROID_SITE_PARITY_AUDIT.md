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
