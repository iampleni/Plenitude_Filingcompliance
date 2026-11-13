# Plenitude AI Income Tax Filing Agent — integration notes

## Included in this build
- Adds an authenticated multi-form tax return workspace for ITR-1 through ITR-7.
- Supports individual, HUF, proprietorship, partnership firm, LLP, company, AOP, BOI, trust/institution and other assessee categories.
- Saves taxpayer-entered return working papers as JSONB in PostgreSQL.
- Adds structural validation, review status, and a taxpayer-approval record.
- Preserves the existing TaxDesk/Plenitude routes and the existing individual tax workspace.

## Apply the database migration
The existing `server/src/migrate.js` executes `server/src/schema.sql`, which is additive (`CREATE TABLE IF NOT EXISTS`). Back up PostgreSQL first, then run:

```bash
cd server
npm install
npm run migrate
npm run dev
```

Frontend:

```bash
cd client
npm install
npm run dev
```

The authenticated UI is available at `/ai-tax-agent`; API base path is `/api/tax-agent/returns`. Add `TAX_DATA_ENCRYPTION_KEY` to the Render backend environment (at least 32 random characters; keep it secret and back it up securely). PAN values are stored encrypted with AES-256-GCM; the UI receives only a masked PAN.

## Current safety boundary
This integration is a working preparation/workflow foundation, not a production-ready statutory tax engine. The included checks validate the PAN format, supported ITR form, and JSON payload shape only. They do not calculate tax, determine ITR eligibility, implement every CBDT validation, generate an official ITR JSON payload, or submit a return. The approve endpoint records approval only; it deliberately does not submit anything.

Never collect or persist the taxpayer's e-Filing portal password, OTP, session cookie, or authentication token. PAN is encrypted at rest using `TAX_DATA_ENCRYPTION_KEY`; do not rotate or lose this key without a planned re-encryption process. Filing integration must be implemented only after Plenitude completes the applicable ERI onboarding/authorization and obtains the current API specifications and credentials. Otherwise use a taxpayer-assisted official-portal workflow.

## Production implementation phases
1. Import and version the official AY-specific ITR schemas, change logs, validation PDFs/rules and utility versions published by the Income Tax Department.
2. Implement form-specific eligibility and validation for ITR-1 to ITR-7, with test fixtures for each assessment year.
3. Add document intake/OCR for Form 16, AIS/TIS, Form 26AS, bank statements, financial statements, GST returns and capital-gains statements. Extracted values must be source-linked and confirmed by the taxpayer or reviewer.
4. Implement a deterministic, versioned tax computation engine. The LLM may extract/classify/explain but must never be the source of arithmetic or legal eligibility decisions.
5. Generate official-form JSON matching the applicable notified schema and validate it against the current Department schema and rules.
6. Add a reviewer queue, immutable audit trail, explicit taxpayer consent, approval version/hash, and ERI API adapter only after authorization.
7. Add filing response, acknowledgement number, timestamp, and e-verification tracking only through supported official integration.

## Important implementation note
The existing project archive supplied for this integration is an Express + PostgreSQL + React/Vite application. This patch therefore extends the existing Express backend rather than introducing a second FastAPI service, avoiding a second authentication/database boundary. A separate Python worker can be introduced later for OCR and document processing if required.
