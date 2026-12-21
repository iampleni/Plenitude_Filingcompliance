--
-- PostgreSQL database dump
--

\restrict L4WmAF43tjKeXdo5dcx7pMcRO2N0f9YVwGew6LD7lFTgSdhKTJNWcaDtbnTxYqb

-- Dumped from database version 18.6 (Debian 18.6-1.pgdg12+2)
-- Dumped by pg_dump version 18.4

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

-- *not* creating schema, since initdb creates it


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: cart_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cart_items (
    id integer NOT NULL,
    cart_id integer NOT NULL,
    product_id integer NOT NULL,
    quantity integer DEFAULT 1 NOT NULL
);


--
-- Name: cart_items_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.cart_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: cart_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.cart_items_id_seq OWNED BY public.cart_items.id;


--
-- Name: carts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.carts (
    id integer NOT NULL,
    user_id integer NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: carts_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.carts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: carts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.carts_id_seq OWNED BY public.carts.id;


--
-- Name: client_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.client_profiles (
    user_id integer NOT NULL,
    entity_type text DEFAULT 'individual'::text NOT NULL,
    legal_name text,
    pan text,
    gstin text,
    aadhaar_last4 text,
    date_of_birth date,
    address_line1 text,
    address_line2 text,
    city text,
    state text,
    pincode text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: email_log; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.email_log (
    id integer NOT NULL,
    user_id integer,
    to_email text NOT NULL,
    subject text NOT NULL,
    body text,
    status text DEFAULT 'logged'::text NOT NULL,
    error text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: email_log_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.email_log_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: email_log_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.email_log_id_seq OWNED BY public.email_log.id;


--
-- Name: filing_documents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.filing_documents (
    id integer NOT NULL,
    service_request_id integer NOT NULL,
    user_id integer NOT NULL,
    original_name text NOT NULL,
    stored_name text NOT NULL,
    mime_type text,
    size_bytes integer NOT NULL,
    uploaded_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: filing_documents_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.filing_documents_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: filing_documents_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.filing_documents_id_seq OWNED BY public.filing_documents.id;


--
-- Name: individual_tax_returns; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.individual_tax_returns (
    id bigint NOT NULL,
    user_id integer NOT NULL,
    financial_year text NOT NULL,
    assessment_year text NOT NULL,
    tax_regime text DEFAULT 'undecided'::text NOT NULL,
    status text DEFAULT 'draft'::text NOT NULL,
    salary_income numeric(14,2) DEFAULT 0 NOT NULL,
    house_property_income numeric(14,2) DEFAULT 0 NOT NULL,
    business_income numeric(14,2) DEFAULT 0 NOT NULL,
    capital_gains_income numeric(14,2) DEFAULT 0 NOT NULL,
    other_income numeric(14,2) DEFAULT 0 NOT NULL,
    section_80c numeric(14,2) DEFAULT 0 NOT NULL,
    section_80d numeric(14,2) DEFAULT 0 NOT NULL,
    other_deductions numeric(14,2) DEFAULT 0 NOT NULL,
    tax_paid_tds numeric(14,2) DEFAULT 0 NOT NULL,
    tax_paid_advance numeric(14,2) DEFAULT 0 NOT NULL,
    tax_paid_self_assessment numeric(14,2) DEFAULT 0 NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT individual_tax_returns_assessment_year_check CHECK ((assessment_year ~ '^20[0-9]{2}-[0-9]{2}$'::text)),
    CONSTRAINT individual_tax_returns_business_income_check CHECK ((business_income >= (0)::numeric)),
    CONSTRAINT individual_tax_returns_capital_gains_income_check CHECK ((capital_gains_income >= (0)::numeric)),
    CONSTRAINT individual_tax_returns_financial_year_check CHECK ((financial_year ~ '^20[0-9]{2}-[0-9]{2}$'::text)),
    CONSTRAINT individual_tax_returns_house_property_income_check CHECK ((house_property_income >= (0)::numeric)),
    CONSTRAINT individual_tax_returns_other_deductions_check CHECK ((other_deductions >= (0)::numeric)),
    CONSTRAINT individual_tax_returns_other_income_check CHECK ((other_income >= (0)::numeric)),
    CONSTRAINT individual_tax_returns_salary_income_check CHECK ((salary_income >= (0)::numeric)),
    CONSTRAINT individual_tax_returns_section_80c_check CHECK ((section_80c >= (0)::numeric)),
    CONSTRAINT individual_tax_returns_section_80d_check CHECK ((section_80d >= (0)::numeric)),
    CONSTRAINT individual_tax_returns_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'ready_for_review'::text, 'under_review'::text, 'filed'::text, 'cancelled'::text]))),
    CONSTRAINT individual_tax_returns_tax_paid_advance_check CHECK ((tax_paid_advance >= (0)::numeric)),
    CONSTRAINT individual_tax_returns_tax_paid_self_assessment_check CHECK ((tax_paid_self_assessment >= (0)::numeric)),
    CONSTRAINT individual_tax_returns_tax_paid_tds_check CHECK ((tax_paid_tds >= (0)::numeric)),
    CONSTRAINT individual_tax_returns_tax_regime_check CHECK ((tax_regime = ANY (ARRAY['old'::text, 'new'::text, 'undecided'::text])))
);


--
-- Name: individual_tax_returns_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.individual_tax_returns_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: individual_tax_returns_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.individual_tax_returns_id_seq OWNED BY public.individual_tax_returns.id;


--
-- Name: order_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.order_items (
    id integer NOT NULL,
    order_id integer NOT NULL,
    product_id integer NOT NULL,
    product_name text NOT NULL,
    unit_price numeric(12,2) NOT NULL,
    quantity integer NOT NULL,
    tax_rate numeric(5,2) DEFAULT 18 NOT NULL
);


--
-- Name: order_items_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.order_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: order_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.order_items_id_seq OWNED BY public.order_items.id;


--
-- Name: orders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.orders (
    id integer NOT NULL,
    user_id integer NOT NULL,
    order_number text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    subtotal numeric(12,2) NOT NULL,
    tax_total numeric(12,2) NOT NULL,
    total numeric(12,2) NOT NULL,
    currency text DEFAULT 'INR'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: orders_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.orders_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: orders_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.orders_id_seq OWNED BY public.orders.id;


--
-- Name: password_resets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.password_resets (
    id integer NOT NULL,
    user_id integer NOT NULL,
    token_hash text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: password_resets_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.password_resets_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: password_resets_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.password_resets_id_seq OWNED BY public.password_resets.id;


--
-- Name: payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payments (
    id integer NOT NULL,
    order_id integer NOT NULL,
    provider text DEFAULT 'razorpay'::text NOT NULL,
    provider_order_id text,
    provider_payment_id text,
    amount numeric(12,2) NOT NULL,
    status text DEFAULT 'created'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: payments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.payments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: payments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.payments_id_seq OWNED BY public.payments.id;


--
-- Name: pending_registrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pending_registrations (
    id integer NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    phone text,
    password_hash text NOT NULL,
    otp_hash text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT pending_registrations_attempts_check CHECK (((attempts >= 0) AND (attempts <= 5)))
);


--
-- Name: pending_registrations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.pending_registrations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: pending_registrations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.pending_registrations_id_seq OWNED BY public.pending_registrations.id;


--
-- Name: products; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.products (
    id integer NOT NULL,
    sku text NOT NULL,
    name text NOT NULL,
    category text NOT NULL,
    description text,
    price numeric(12,2) NOT NULL,
    tax_rate numeric(5,2) DEFAULT 18 NOT NULL,
    turnaround_days integer DEFAULT 7 NOT NULL,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: products_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.products_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: products_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.products_id_seq OWNED BY public.products.id;


--
-- Name: service_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.service_requests (
    id integer NOT NULL,
    user_id integer NOT NULL,
    order_id integer,
    product_id integer,
    title text NOT NULL,
    status text DEFAULT 'submitted'::text NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: service_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.service_requests_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: service_requests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.service_requests_id_seq OWNED BY public.service_requests.id;


--
-- Name: tax_agent_returns; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tax_agent_returns (
    id bigint NOT NULL,
    user_id integer NOT NULL,
    itr_form text NOT NULL,
    assessee_type text NOT NULL,
    pan_ciphertext text NOT NULL,
    pan_masked character varying(10) NOT NULL,
    financial_year character varying(7) NOT NULL,
    assessment_year character varying(7) NOT NULL,
    status text DEFAULT 'draft'::text NOT NULL,
    return_data jsonb DEFAULT '{}'::jsonb NOT NULL,
    validation_results jsonb DEFAULT '[]'::jsonb NOT NULL,
    ai_preparation_notes text,
    taxpayer_notes text,
    taxpayer_approved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT tax_agent_returns_assessment_year_check CHECK (((assessment_year)::text ~ '^20[0-9]{2}-[0-9]{2}$'::text)),
    CONSTRAINT tax_agent_returns_financial_year_check CHECK (((financial_year)::text ~ '^20[0-9]{2}-[0-9]{2}$'::text)),
    CONSTRAINT tax_agent_returns_itr_form_check CHECK ((itr_form = ANY (ARRAY['ITR-1'::text, 'ITR-2'::text, 'ITR-3'::text, 'ITR-4'::text, 'ITR-5'::text, 'ITR-6'::text, 'ITR-7'::text]))),
    CONSTRAINT tax_agent_returns_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'prepared'::text, 'needs_review'::text, 'taxpayer_approved'::text])))
);


--
-- Name: tax_agent_returns_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.tax_agent_returns_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: tax_agent_returns_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.tax_agent_returns_id_seq OWNED BY public.tax_agent_returns.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id integer NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    phone text,
    password_hash text NOT NULL,
    role text DEFAULT 'client'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: cart_items id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cart_items ALTER COLUMN id SET DEFAULT nextval('public.cart_items_id_seq'::regclass);


--
-- Name: carts id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carts ALTER COLUMN id SET DEFAULT nextval('public.carts_id_seq'::regclass);


--
-- Name: email_log id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_log ALTER COLUMN id SET DEFAULT nextval('public.email_log_id_seq'::regclass);


--
-- Name: filing_documents id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.filing_documents ALTER COLUMN id SET DEFAULT nextval('public.filing_documents_id_seq'::regclass);


--
-- Name: individual_tax_returns id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.individual_tax_returns ALTER COLUMN id SET DEFAULT nextval('public.individual_tax_returns_id_seq'::regclass);


--
-- Name: order_items id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_items ALTER COLUMN id SET DEFAULT nextval('public.order_items_id_seq'::regclass);


--
-- Name: orders id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders ALTER COLUMN id SET DEFAULT nextval('public.orders_id_seq'::regclass);


--
-- Name: password_resets id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_resets ALTER COLUMN id SET DEFAULT nextval('public.password_resets_id_seq'::regclass);


--
-- Name: payments id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments ALTER COLUMN id SET DEFAULT nextval('public.payments_id_seq'::regclass);


--
-- Name: pending_registrations id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pending_registrations ALTER COLUMN id SET DEFAULT nextval('public.pending_registrations_id_seq'::regclass);


--
-- Name: products id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products ALTER COLUMN id SET DEFAULT nextval('public.products_id_seq'::regclass);


--
-- Name: service_requests id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service_requests ALTER COLUMN id SET DEFAULT nextval('public.service_requests_id_seq'::regclass);


--
-- Name: tax_agent_returns id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tax_agent_returns ALTER COLUMN id SET DEFAULT nextval('public.tax_agent_returns_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Data for Name: cart_items; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.cart_items (id, cart_id, product_id, quantity) FROM stdin;
\.


--
-- Data for Name: carts; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.carts (id, user_id, status, created_at) FROM stdin;
1	2	active	2026-10-19 06:09:52.960962+00
\.


--
-- Data for Name: client_profiles; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.client_profiles (user_id, entity_type, legal_name, pan, gstin, aadhaar_last4, date_of_birth, address_line1, address_line2, city, state, pincode, updated_at) FROM stdin;
\.


--
-- Data for Name: email_log; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.email_log (id, user_id, to_email, subject, body, status, error, created_at) FROM stdin;
1	\N	pillai.rajeev16@gmail.com	Verify your email – Plenitude Filingcompliance	[message body redacted]	logged	\N	2026-11-14 08:40:58.116635+00
\.


--
-- Data for Name: filing_documents; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.filing_documents (id, service_request_id, user_id, original_name, stored_name, mime_type, size_bytes, uploaded_at) FROM stdin;
\.


--
-- Data for Name: individual_tax_returns; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.individual_tax_returns (id, user_id, financial_year, assessment_year, tax_regime, status, salary_income, house_property_income, business_income, capital_gains_income, other_income, section_80c, section_80d, other_deductions, tax_paid_tds, tax_paid_advance, tax_paid_self_assessment, notes, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: order_items; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.order_items (id, order_id, product_id, product_name, unit_price, quantity, tax_rate) FROM stdin;
\.


--
-- Data for Name: orders; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.orders (id, user_id, order_number, status, subtotal, tax_total, total, currency, created_at) FROM stdin;
\.


--
-- Data for Name: password_resets; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.password_resets (id, user_id, token_hash, expires_at, created_at) FROM stdin;
\.


--
-- Data for Name: payments; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.payments (id, order_id, provider, provider_order_id, provider_payment_id, amount, status, created_at) FROM stdin;
\.


--
-- Data for Name: pending_registrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.pending_registrations (id, name, email, phone, password_hash, otp_hash, expires_at, attempts, created_at) FROM stdin;
1	Indhu Rajeev	pillai.rajeev16@gmail.com	7558849129	$2a$12$ttiZIJxLO7mlrR3zX1mkJOb.SBr0cLkdXvlEVn2.1Mo2YGgrGrY3O	178d3beb26440a8582978d2513d81989dbc224cab222f300e916ff1fcb472725	2026-11-14 08:50:58.113199+00	0	2026-11-14 08:40:58.113199+00
\.


--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.products (id, sku, name, category, description, price, tax_rate, turnaround_days, active, created_at) FROM stdin;
1	ITR-1	Income Tax Return — ITR-1 (Salaried)	Income Tax	Filing of ITR-1 Sahaj for resident individuals with income from salary, one house property and other sources up to ₹50 lakh.	1499.00	18.00	3	t	2026-10-19 04:20:42.54492+00
2	ITR-2	Income Tax Return — ITR-2 (Capital Gains)	Income Tax	Filing of ITR-2 for individuals/HUF with capital gains, more than one house property or foreign assets.	3499.00	18.00	5	t	2026-10-19 04:20:42.54492+00
3	ITR-3	Income Tax Return — ITR-3 (Business/Profession)	Income Tax	Filing of ITR-3 for individuals/HUF carrying on a business or profession with books of accounts.	5999.00	18.00	7	t	2026-10-19 04:20:42.54492+00
4	TDS-RET	TDS Return Filing (Quarterly)	Income Tax	Preparation and filing of quarterly TDS statements (24Q/26Q/27Q) with Form 16/16A generation.	2499.00	18.00	5	t	2026-10-19 04:20:42.54492+00
5	GST-REG	GST Registration	GST	End-to-end GST registration including application drafting, ARN tracking and certificate download.	1999.00	18.00	7	t	2026-10-19 04:20:42.54492+00
6	GST-RET-1	GST Return Filing — GSTR-1 & 3B (Monthly)	GST	Monthly filing of outward supply returns (GSTR-1) and summary returns (GSTR-3B) with reconciliation.	1299.00	18.00	2	t	2026-10-19 04:20:42.54492+00
7	GST-RET-Q	GST Return Filing — Quarterly (QRMP)	GST	Quarterly return filing under the QRMP scheme, including IFF for the first two months.	2999.00	18.00	3	t	2026-10-19 04:20:42.54492+00
8	GST-AMD	GST Amendment / Core Field Change	GST	Amendments to registration details such as address, business name, additional place of business or signatory.	999.00	18.00	5	t	2026-10-19 04:20:42.54492+00
9	CO-INC	Private Limited Company Incorporation	Registrations	Company incorporation with SPICe+ including DIN, PAN, TAN, GST and bank account assistance.	7999.00	18.00	15	t	2026-10-19 04:20:42.54492+00
10	LLP-INC	LLP Incorporation	Registrations	Limited Liability Partnership formation with FiLLiP, DPIN and agreement drafting.	5999.00	18.00	12	t	2026-10-19 04:20:42.54492+00
11	TRADEMARK	Trademark Registration (TM-A)	Registrations	Trademark search and filing of TM-A application for one class, including examination response support.	6499.00	18.00	10	t	2026-10-19 04:20:42.54492+00
12	MSME-REG	MSME / Udyam Registration	Registrations	Udyam (MSME) registration for micro, small and medium enterprises with certificate.	799.00	18.00	2	t	2026-10-19 04:20:42.54492+00
13	ROC-AOC4	ROC Annual Filing — AOC-4 & MGT-7	ROC & Corporate	Annual filings with the Registrar of Companies including financial statements and annual return.	4499.00	18.00	10	t	2026-10-19 04:20:42.54492+00
14	PF-ESIC	PF & ESIC Registration + Monthly Returns	Payroll Compliance	Provident Fund and ESIC registration along with monthly ECR return filing.	2199.00	18.00	6	t	2026-10-19 04:20:42.54492+00
15	PT-REG	Professional Tax Registration	Payroll Compliance	State-wise professional tax registration (PTRC/PTEC) and enrolment support.	1499.00	18.00	7	t	2026-10-19 04:20:42.54492+00
16	DSC	Digital Signature Certificate (Class 3)	Registrations	Class 3 DSC issuance for directors, partners and authorised signatories (2-year validity).	1299.00	18.00	3	t	2026-10-19 04:20:42.54492+00
\.


--
-- Data for Name: service_requests; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.service_requests (id, user_id, order_id, product_id, title, status, notes, created_at) FROM stdin;
\.


--
-- Data for Name: tax_agent_returns; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.tax_agent_returns (id, user_id, itr_form, assessee_type, pan_ciphertext, pan_masked, financial_year, assessment_year, status, return_data, validation_results, ai_preparation_notes, taxpayer_notes, taxpayer_approved_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, name, email, phone, password_hash, role, created_at) FROM stdin;
1	Administrator	admin@taxdesk.local	\N	$2a$10$5wMC/PlbL8WTYd3DdkyGIufzuGMYpzsUtaAxL//CTC6vjA4.6YdS.	admin	2026-10-19 04:21:35.961985+00
2	Indhu	indhu@gmail.com	8976655522	$2a$10$rHaXxABNa/igpoBgckxhV.AZIfw0.gNZziOY/ErD8LXqYw0ZlrtjC	client	2026-10-19 06:09:52.455431+00
\.


--
-- Name: cart_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.cart_items_id_seq', 1, false);


--
-- Name: carts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.carts_id_seq', 1, true);


--
-- Name: email_log_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.email_log_id_seq', 1, true);


--
-- Name: filing_documents_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.filing_documents_id_seq', 1, false);


--
-- Name: individual_tax_returns_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.individual_tax_returns_id_seq', 1, false);


--
-- Name: order_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.order_items_id_seq', 1, false);


--
-- Name: orders_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.orders_id_seq', 1, false);


--
-- Name: password_resets_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.password_resets_id_seq', 1, false);


--
-- Name: payments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.payments_id_seq', 1, false);


--
-- Name: pending_registrations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.pending_registrations_id_seq', 2, true);


--
-- Name: products_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.products_id_seq', 16, true);


--
-- Name: service_requests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.service_requests_id_seq', 1, false);


--
-- Name: tax_agent_returns_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.tax_agent_returns_id_seq', 1, false);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_id_seq', 2, true);


--
-- Name: cart_items cart_items_cart_id_product_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cart_items
    ADD CONSTRAINT cart_items_cart_id_product_id_key UNIQUE (cart_id, product_id);


--
-- Name: cart_items cart_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cart_items
    ADD CONSTRAINT cart_items_pkey PRIMARY KEY (id);


--
-- Name: carts carts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carts
    ADD CONSTRAINT carts_pkey PRIMARY KEY (id);


--
-- Name: client_profiles client_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.client_profiles
    ADD CONSTRAINT client_profiles_pkey PRIMARY KEY (user_id);


--
-- Name: email_log email_log_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_log
    ADD CONSTRAINT email_log_pkey PRIMARY KEY (id);


--
-- Name: filing_documents filing_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.filing_documents
    ADD CONSTRAINT filing_documents_pkey PRIMARY KEY (id);


--
-- Name: individual_tax_returns individual_tax_returns_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.individual_tax_returns
    ADD CONSTRAINT individual_tax_returns_pkey PRIMARY KEY (id);


--
-- Name: individual_tax_returns individual_tax_returns_user_id_financial_year_assessment_ye_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.individual_tax_returns
    ADD CONSTRAINT individual_tax_returns_user_id_financial_year_assessment_ye_key UNIQUE (user_id, financial_year, assessment_year, id);


--
-- Name: order_items order_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_pkey PRIMARY KEY (id);


--
-- Name: orders orders_order_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_order_number_key UNIQUE (order_number);


--
-- Name: orders orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (id);


--
-- Name: password_resets password_resets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_resets
    ADD CONSTRAINT password_resets_pkey PRIMARY KEY (id);


--
-- Name: password_resets password_resets_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_resets
    ADD CONSTRAINT password_resets_token_hash_key UNIQUE (token_hash);


--
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (id);


--
-- Name: pending_registrations pending_registrations_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pending_registrations
    ADD CONSTRAINT pending_registrations_email_key UNIQUE (email);


--
-- Name: pending_registrations pending_registrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pending_registrations
    ADD CONSTRAINT pending_registrations_pkey PRIMARY KEY (id);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: products products_sku_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_sku_key UNIQUE (sku);


--
-- Name: service_requests service_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service_requests
    ADD CONSTRAINT service_requests_pkey PRIMARY KEY (id);


--
-- Name: tax_agent_returns tax_agent_returns_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tax_agent_returns
    ADD CONSTRAINT tax_agent_returns_pkey PRIMARY KEY (id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: idx_cart_items_cart; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_cart_items_cart ON public.cart_items USING btree (cart_id);


--
-- Name: idx_email_log_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_email_log_user ON public.email_log USING btree (user_id);


--
-- Name: idx_filing_documents_request; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_filing_documents_request ON public.filing_documents USING btree (service_request_id);


--
-- Name: idx_individual_tax_returns_user_updated; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_individual_tax_returns_user_updated ON public.individual_tax_returns USING btree (user_id, updated_at DESC);


--
-- Name: idx_order_items_order; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_order_items_order ON public.order_items USING btree (order_id);


--
-- Name: idx_orders_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_orders_user ON public.orders USING btree (user_id);


--
-- Name: idx_service_requests_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_service_requests_user ON public.service_requests USING btree (user_id);


--
-- Name: idx_tax_agent_returns_pan_ay; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tax_agent_returns_pan_ay ON public.tax_agent_returns USING btree (pan_masked, assessment_year);


--
-- Name: idx_tax_agent_returns_user_updated; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tax_agent_returns_user_updated ON public.tax_agent_returns USING btree (user_id, updated_at DESC);


--
-- Name: password_resets_expires_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX password_resets_expires_at_idx ON public.password_resets USING btree (expires_at);


--
-- Name: password_resets_user_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX password_resets_user_id_idx ON public.password_resets USING btree (user_id);


--
-- Name: pending_registrations_expires_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX pending_registrations_expires_at_idx ON public.pending_registrations USING btree (expires_at);


--
-- Name: cart_items cart_items_cart_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cart_items
    ADD CONSTRAINT cart_items_cart_id_fkey FOREIGN KEY (cart_id) REFERENCES public.carts(id) ON DELETE CASCADE;


--
-- Name: cart_items cart_items_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cart_items
    ADD CONSTRAINT cart_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id);


--
-- Name: carts carts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carts
    ADD CONSTRAINT carts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: client_profiles client_profiles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.client_profiles
    ADD CONSTRAINT client_profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: email_log email_log_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_log
    ADD CONSTRAINT email_log_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: filing_documents filing_documents_service_request_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.filing_documents
    ADD CONSTRAINT filing_documents_service_request_id_fkey FOREIGN KEY (service_request_id) REFERENCES public.service_requests(id) ON DELETE CASCADE;


--
-- Name: filing_documents filing_documents_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.filing_documents
    ADD CONSTRAINT filing_documents_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: individual_tax_returns individual_tax_returns_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.individual_tax_returns
    ADD CONSTRAINT individual_tax_returns_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: order_items order_items_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE CASCADE;


--
-- Name: order_items order_items_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id);


--
-- Name: orders orders_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: password_resets password_resets_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_resets
    ADD CONSTRAINT password_resets_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: payments payments_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE CASCADE;


--
-- Name: service_requests service_requests_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service_requests
    ADD CONSTRAINT service_requests_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE SET NULL;


--
-- Name: service_requests service_requests_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service_requests
    ADD CONSTRAINT service_requests_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id);


--
-- Name: service_requests service_requests_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service_requests
    ADD CONSTRAINT service_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: tax_agent_returns tax_agent_returns_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tax_agent_returns
    ADD CONSTRAINT tax_agent_returns_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict L4WmAF43tjKeXdo5dcx7pMcRO2N0f9YVwGew6LD7lFTgSdhKTJNWcaDtbnTxYqb

