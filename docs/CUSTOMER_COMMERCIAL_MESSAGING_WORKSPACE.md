# Customer, Messaging and Commercial Workspace

## Product direction

Use one customer identity and one shared backend for the website and Android app. Keep communication and commercial operations as separate workspaces, but connect them through the same customer and request records.

This follows the workflow patterns visible in the official KONE myKONE, Otis Customer Portal and TK Elevator customer portal material: customers should have a clear view of requests, projects, documents, offers and service history; staff should have explicit queues and next actions instead of passive lists.

## Navigation groups

### Customer relations
- Consultation requests: intake, contact status and follow-up.
- Messages and conversations: customer support and user-to-user conversations, replies, status and priority.
- A quotation request appearing in a conversation is a reference to the commercial request, not a quotation editor inside chat. The conversation links staff to the commercial queue.

### Sales and finance
- Price inquiry and equipment quotation queue: the operational queue for all catalogue quote requests and price inquiries.
- Quotation drafting and issuance: edit requested lines, add other parts/services, price, validity and terms, then issue a revisioned quotation.
- Issued quotations: customer-visible official document, acceptance/rejection and revision history.
- Orders: created from accepted quotations and tracked through fulfillment.
- Final invoices: separate from quotations; support registered or walk-in customers, itemized services, discount, tax and payment balance.
- After-sales: service requests and status tracking.

### Platform and operations
- User roles, engineering projects, catalogue/pricing, partner approvals and project assignments.

## Customer account workspace

The account page should show, in order:
1. Account identity and privacy controls.
2. My commercial workspace: inquiries, equipment quote requests, issued quotations, orders, after-sales requests and final invoices.
3. Messages and conversations.

The dashboard and account page use the same CommercialDashboard component and the same authenticated API. No separate mobile database or duplicate business record is introduced.

## Core rules

- A quotation is not a chat message. Issuing it creates a quotation record owned by the selected customer account.
- A customer can see only quotations whose customer_id equals their authenticated user id.
- A catalogue request creates both a commercial price inquiry and a conversation reference. The commercial inquiry is the place to price and issue the quote; the conversation is the place to discuss it.
- Messages may optionally reference an already-issued quotation or a submitted equipment request. The attachment controls stay collapsed by default so chat remains focused on conversation.
- Catalogue maintenance is separate from quote processing. The catalogue screen must not be a second, read-only quote-request inbox.
- Final invoices remain independent of quotations and can be issued to a registered customer or a walk-in customer.
- Website and Android WebView must render the same workflow from the shared React application and shared API.

## Current implementation changes

- Customer account page now includes the shared CommercialDashboard before the message inbox.
- Admin dashboard quick navigation is grouped into Customer relations, Sales & finance, and Platform & operations.
- Equipment catalogue management no longer duplicates the quotation-request queue.
- Commercial price inquiry cards explicitly identify catalogue equipment quotation requests and provide the pricing/issuance workflow.
- SupportInbox keeps commercial attachments optional and collapsed. Admins can jump from a quotation-request attachment to the commercial workspace.
- Loading quotation history and equipment request history in the message composer is independent, so one failed endpoint does not hide the other.

## Acceptance checks before declaring complete

1. Issue a standalone quotation to an existing customer account. Sign in as that exact account and verify the same quote number, line items, total, status and download/accept actions appear on the Account page and Dashboard.
2. Submit an equipment quote request from the catalogue. Verify it appears in the admin commercial queue and in the related support conversation, with the same request reference.
3. From the support conversation, use the commercial-workspace link, price the request and issue a quotation. Verify the customer sees the quotation and the request status becomes quoted.
4. Verify a customer cannot see another customer's quotations or invoices.
5. Verify an administrator can find the customer, review the conversation, issue a quotation and track the resulting order without switching between unrelated customer identities.
6. Verify the final invoice remains separate from the quotation and is visible to the intended registered customer when linked to an account.
7. Repeat the same key flows in Android APK; the app must use the same API and data as the website.
8. Check narrow mobile layout: grouped navigation, quote tables, attachment disclosure and document actions must remain usable without horizontal page overflow.

## Explicit non-goals

- Do not merge chat messages and quotations into one database record.
- Do not issue financial quotations from the chat composer.
- Do not remove the ability to attach an existing quotation or equipment request to a message.
- Do not create a second database, parallel application, or additional Git branch for this work.
