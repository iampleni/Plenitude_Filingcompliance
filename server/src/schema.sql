-- TaxDesk database schema
-- Safe to run repeatedly.

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT UNIQUE NOT NULL,
  phone         TEXT,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'client',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id              SERIAL PRIMARY KEY,
  sku             TEXT UNIQUE NOT NULL,
  name            TEXT NOT NULL,
  category        TEXT NOT NULL,
  description     TEXT,
  price           NUMERIC(12,2) NOT NULL,
  tax_rate        NUMERIC(5,2) NOT NULL DEFAULT 18,
  turnaround_days INTEGER NOT NULL DEFAULT 7,
  active          BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS carts (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status     TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cart_items (
  id         SERIAL PRIMARY KEY,
  cart_id    INTEGER NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity   INTEGER NOT NULL DEFAULT 1,
  UNIQUE (cart_id, product_id)
);

CREATE TABLE IF NOT EXISTS orders (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  order_number TEXT UNIQUE NOT NULL,
  status       TEXT NOT NULL DEFAULT 'pending',
  subtotal     NUMERIC(12,2) NOT NULL,
  tax_total    NUMERIC(12,2) NOT NULL,
  total        NUMERIC(12,2) NOT NULL,
  currency     TEXT NOT NULL DEFAULT 'INR',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id           SERIAL PRIMARY KEY,
  order_id     INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id   INTEGER NOT NULL REFERENCES products(id),
  product_name TEXT NOT NULL,
  unit_price   NUMERIC(12,2) NOT NULL,
  quantity     INTEGER NOT NULL,
  tax_rate     NUMERIC(5,2) NOT NULL DEFAULT 18
);

CREATE TABLE IF NOT EXISTS payments (
  id                  SERIAL PRIMARY KEY,
  order_id            INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  provider            TEXT NOT NULL DEFAULT 'razorpay',
  provider_order_id   TEXT,
  provider_payment_id TEXT,
  amount              NUMERIC(12,2) NOT NULL,
  status              TEXT NOT NULL DEFAULT 'created',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS service_requests (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  order_id   INTEGER REFERENCES orders(id) ON DELETE SET NULL,
  product_id INTEGER REFERENCES products(id),
  title      TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'submitted',
  notes      TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_service_requests_user ON service_requests(user_id);

-- Extended client profile (one row per user). Used to pre-fill statutory details
-- that filings and registrations need.
CREATE TABLE IF NOT EXISTS client_profiles (
  user_id       INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  entity_type   TEXT NOT NULL DEFAULT 'individual',
  legal_name    TEXT,
  pan           TEXT,
  gstin         TEXT,
  aadhaar_last4 TEXT,
  date_of_birth DATE,
  address_line1 TEXT,
  address_line2 TEXT,
  city          TEXT,
  state         TEXT,
  pincode       TEXT,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Documents uploaded against a filing (allowed only once its order is paid).
CREATE TABLE IF NOT EXISTS filing_documents (
  id                 SERIAL PRIMARY KEY,
  service_request_id INTEGER NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  user_id            INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  original_name      TEXT NOT NULL,
  stored_name        TEXT NOT NULL,
  mime_type          TEXT,
  size_bytes         INTEGER NOT NULL,
  uploaded_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Audit log of every notification the system attempted to send.
CREATE TABLE IF NOT EXISTS email_log (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  to_email   TEXT NOT NULL,
  subject    TEXT NOT NULL,
  body       TEXT,
  status     TEXT NOT NULL DEFAULT 'logged',
  error      TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_filing_documents_request ON filing_documents(service_request_id);
CREATE INDEX IF NOT EXISTS idx_email_log_user ON email_log(user_id);

-- Individual income-tax return preparation workspace. This stores customer-entered
-- source amounts only; it deliberately does not represent a computed tax liability.
CREATE TABLE IF NOT EXISTS individual_tax_returns (
  id BIGSERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  financial_year TEXT NOT NULL CHECK (financial_year ~ '^20[0-9]{2}-[0-9]{2}$'),
  assessment_year TEXT NOT NULL CHECK (assessment_year ~ '^20[0-9]{2}-[0-9]{2}$'),
  tax_regime TEXT NOT NULL DEFAULT 'undecided' CHECK (tax_regime IN ('old','new','undecided')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','ready_for_review','under_review','filed','cancelled')),
  salary_income NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (salary_income >= 0),
  house_property_income NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (house_property_income >= 0),
  business_income NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (business_income >= 0),
  capital_gains_income NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (capital_gains_income >= 0),
  other_income NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (other_income >= 0),
  section_80c NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (section_80c >= 0),
  section_80d NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (section_80d >= 0),
  other_deductions NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (other_deductions >= 0),
  tax_paid_tds NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (tax_paid_tds >= 0),
  tax_paid_advance NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (tax_paid_advance >= 0),
  tax_paid_self_assessment NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (tax_paid_self_assessment >= 0),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, financial_year, assessment_year, id)
);
CREATE INDEX IF NOT EXISTS idx_individual_tax_returns_user_updated
  ON individual_tax_returns(user_id, updated_at DESC);


-- Single-use password recovery tokens. Only SHA-256 token hashes are stored.
CREATE TABLE IF NOT EXISTS password_resets (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS password_resets_user_id_idx ON password_resets(user_id);
CREATE INDEX IF NOT EXISTS password_resets_expires_at_idx ON password_resets(expires_at);


-- Pending registrations. No users row is created until email OTP verification.
CREATE TABLE IF NOT EXISTS pending_registrations (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  password_hash TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0 AND attempts <= 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS pending_registrations_expires_at_idx
  ON pending_registrations(expires_at);

-- Multi-form AI tax preparation workspace. JSON payload is versioned by AY;
-- never store Income Tax portal passwords, OTPs, or authentication secrets here.
CREATE TABLE IF NOT EXISTS tax_agent_returns (
  id BIGSERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  itr_form TEXT NOT NULL CHECK (itr_form IN ('ITR-1','ITR-2','ITR-3','ITR-4','ITR-5','ITR-6','ITR-7')),
  assessee_type TEXT NOT NULL,
  pan_ciphertext TEXT NOT NULL,
  pan_masked VARCHAR(10) NOT NULL,
  financial_year VARCHAR(7) NOT NULL CHECK (financial_year ~ '^20[0-9]{2}-[0-9]{2}$'),
  assessment_year VARCHAR(7) NOT NULL CHECK (assessment_year ~ '^20[0-9]{2}-[0-9]{2}$'),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','prepared','needs_review','taxpayer_approved')),
  return_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  validation_results JSONB NOT NULL DEFAULT '[]'::jsonb,
  ai_preparation_notes TEXT,
  taxpayer_notes TEXT,
  taxpayer_approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_tax_agent_returns_user_updated ON tax_agent_returns(user_id,updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_tax_agent_returns_pan_ay ON tax_agent_returns(pan_masked,assessment_year);
