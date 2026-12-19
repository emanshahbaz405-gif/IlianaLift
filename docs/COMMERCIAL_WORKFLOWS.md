# Commercial workflows — API and data model

The commercial backend uses Cloudflare Worker + D1. These endpoints are source changes only until the ordered D1 migrations are applied and the Worker is deployed.

## Roles

- `customer`: create price inquiries, view own inquiries/quotes/orders/service requests, accept or reject own quotes, and request after-sales service for owned projects.
- `partner`: currently cannot create customer inquiries or after-sales requests. Project assignment and partner-scoped access are not implemented yet.
- `admin`: view all commercial records, issue quotations, and update order/service statuses.

All role checks are performed in the Worker. Hiding a control in React is not an authorization boundary.

## Public consultation

1. `POST /send-otp` sends a six-digit MeliPayamak SMS code.
2. `POST /verify-otp` verifies the code and returns a short-lived `verificationToken`.
3. `POST /api/consultations` consumes that token exactly once, binds it to the same normalized phone number, and stores the request.
4. Admin queue: `GET /api/admin/consultations`; status update: `POST /api/admin/consultations/{id}/status`.

Consultations do not require an account. The D1 record stores the callback phone, name, optional email, service type, message, status, and timestamps.

## Registered-customer workflow

- `POST /api/price-inquiries`: customer creates an inquiry using a supported category and validated project specs.
- `GET /api/price-inquiries`: list own records; administrators receive the full queue.
- `POST /api/admin/price-inquiries/{id}/quotation`: administrator issues a revisioned quote with line items, currency, optional validity, and notes.
- `GET /api/quotations`: customer sees own quotes; administrators see all.
- `POST /api/quotations/{id}/accept` or `/reject`: only the quote's owning customer may respond. Acceptance creates one order per quotation.
- `GET /api/orders`: customer sees own orders; administrators see all.
- `POST /api/admin/orders/{id}/status`: administrator updates order status.
- `POST /api/after-sales-services`: customer requests maintenance, repair, inspection, modernization, or other service for a project they own.
- `GET /api/after-sales-services`: customer sees own requests; administrators see all.
- `POST /api/admin/after-sales-services/{id}/status`: administrator updates service status.

## Migrations

Apply only after backing up and confirming the correct production D1 database, in this order:

1. `0004_role_based_access_control.sql`
2. `0005_contact_otp.sql`
3. `0006_consultation_requests.sql`
4. `0007_commercial_workflows.sql`

The migrations are not applied by a GitHub commit. No D1 mutation, secret configuration, Worker deployment, or public-site deployment has been performed by this repository work.

## Remaining work

- The active React dashboard now includes customer price-inquiry and after-sales forms, customer quotation acceptance/rejection, order tracking, and administrator queues for inquiries, quotations, orders, and after-sales statuses.
- Add partner project assignment and least-privilege project sharing; partner access is intentionally not granted by role alone.
- Verify currency rounding, quote approval/revision policy, legal terms, retention, privacy notice, and real end-to-end flows before production use.
- Apply migrations only to the confirmed D1 database, configure the MeliPayamak and OTP secrets, and deploy only after backup and owner approval.


## Standalone quotations and exports

- `GET /api/admin/customers` returns only registered customer accounts to the owner/admin quotation editor.
- `POST /api/admin/quotations` issues a quotation directly for the selected customer without requiring a customer price inquiry. The Worker creates a private internal anchor record so the existing quotation revision, order and audit relationships remain intact; `is_internal=1` records are excluded from customer and admin price-inquiry queues.
- The admin dashboard provides editable standalone line items, quantities, unit prices, currency, validity and terms.
- HTML and print/PDF output use the absolute official logo URL, a branded watermark, customer details, an itemized table and company contact footer. PDF is produced through the browser print dialog (Save as PDF).
- XLSX export is a real Office Open XML workbook, not a CSV file with an Excel extension.
- Quotation attachments are accepted only in management support conversations. Peer-to-peer conversations cannot attach financial quotations, and the message API filters attachment metadata to the owning customer (or authorized admin) even if an old/invalid cross-customer attachment row exists. The message attachment download/print endpoint additionally verifies conversation membership, attachment linkage and quotation ownership before returning document data.


## Final sales and service invoices

- Final invoices are independent records; they do not mutate or convert a quotation.
- `POST /api/admin/invoices` issues an invoice either to a registered customer account or to a manually entered external customer who has no website account. For external recipients, name and at least one contact method (phone or email) are required; the invoice stores a customer-detail snapshot and remains in the admin invoice register. The Worker validates every line, computes subtotal, discount, tax and total server-side, and assigns a unique `ILF-YYYYMMDD-XXXXXX` number.
- `GET /api/invoices` returns only the signed-in customer's invoices; the owner receives the complete invoice register.
- `POST /api/admin/invoices/{id}/payment` records the paid amount and derives unpaid, partial or paid status. Issued line items and totals are immutable; payment history is audited.
- Invoice documents include the official IlianaLift logo in the header and a faint logo watermark, company identity/contact details, customer snapshot, itemized goods/services, discount, configurable tax, total, amount paid, balance, notes and signature fields. Print supports Save as PDF; HTML and CSV-for-Excel exports are available.
- Tax is configurable per invoice and defaults to zero. This document is a company sales/service invoice and is not represented as a tax-authority e-invoice or a Samaneh Moadian submission.
