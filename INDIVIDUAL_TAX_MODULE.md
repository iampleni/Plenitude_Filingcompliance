# Individual income-tax workspace — upgrade notes

This change adds an authenticated individual-return working-paper module while preserving the existing TaxDesk catalogue, cart, orders, payments, service requests, profile and admin routes.

## Added files
- `server/src/routes/individualTax.js`: owner-scoped CRUD API for individual return drafts.
- `client/src/pages/IndividualTax.jsx`: draft creation/list/edit screen.

## Updated files
- `server/src/schema.sql`: adds `individual_tax_returns` and an index. The migration is additive and uses `CREATE TABLE IF NOT EXISTS`.
- `server/src/index.js`: mounts `/api/individual-tax/returns`.
- `client/src/App.jsx`: adds protected `/individual-tax` route.
- `client/src/components/Navbar.jsx`: adds the Income Tax navigation item for signed-in clients.

## Apply locally
1. Back up the PostgreSQL database.
2. From `server/`, ensure `.env` points to the intended database.
3. Run `npm install` if dependencies are not installed.
4. Run `npm run migrate`. This re-applies the existing idempotent schema and creates the new table.
5. Run `npm run dev` in `server/`.
6. From `client/`, run `npm install` and `npm run dev`.
7. Sign in as a client and open `/individual-tax`.

## API
All endpoints require the existing Bearer JWT authentication.
- `GET /api/individual-tax/returns`
- `POST /api/individual-tax/returns`
- `GET /api/individual-tax/returns/:id`
- `PUT /api/individual-tax/returns/:id`
- `DELETE /api/individual-tax/returns/:id` (drafts only)

The API validates year format, regime, status and non-negative numeric input. Records are scoped to the authenticated user. The customer endpoint can create only `draft` and `ready_for_review`; privileged review/filing transitions should be implemented separately in an admin/CA workflow.

## Important scope boundary
This is an initial data-capture and working-paper module. It does **not** calculate final taxable income or tax payable, decide ITR form eligibility, generate an official ITR JSON/XML payload, or submit a return. Do not use its entered amounts as a tax computation. Those capabilities require an assessment-year-specific, professionally reviewed ruleset and extensive tests for salary, house property, business/profession, capital gains, deductions, rebate, surcharge, cess, interest, losses, set-off, exemptions and tax credits.

## Before production
- Use a staging database and test migration/rollback strategy first.
- Move uploads to private persistent object storage; the current filesystem upload design should not be assumed durable on ephemeral hosts.
- Encrypt sensitive personal/tax data at rest and in transit; restrict access and establish retention/deletion policies.
- Add CSRF protections if cookie authentication is introduced, rate limiting, stronger password policy, MFA for staff, audit events and security monitoring.
- Add CA/admin review endpoints with role checks before permitting status transitions beyond customer draft/review request.
- Verify tax law, return schemas and official filing integration requirements for each assessment year before enabling computation or e-filing.
