import { Router } from 'express';
import { query } from '../db.js';
import { asyncHandler, authRequired } from '../utils.js';

const router = Router();
router.use(authRequired);

const ALLOWED_STATUSES = new Set(['draft', 'ready_for_review']);
const MONEY_FIELDS = [
  'salary_income', 'house_property_income', 'business_income',
  'capital_gains_income', 'other_income', 'section_80c', 'section_80d',
  'other_deductions', 'tax_paid_tds', 'tax_paid_advance', 'tax_paid_self_assessment'
];
const MAX_AMOUNT = 999999999999.99;
const cleanAmount = (value, field) => {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n) || n < 0 || n > MAX_AMOUNT) {
    const error = new Error(`${field} must be a non-negative valid amount`);
    error.status = 400;
    throw error;
  }
  return Math.round(n * 100) / 100;
};

function validatePayload(body = {}) {
  const financialYear = String(body.financial_year || '');
  const assessmentYear = String(body.assessment_year || '');
  if (!/^20\d{2}-\d{2}$/.test(financialYear) || !/^20\d{2}-\d{2}$/.test(assessmentYear)) {
    const error = new Error('Valid financial_year and assessment_year are required (YYYY-YY)');
    error.status = 400;
    throw error;
  }
  const status = body.status || 'draft';
  if (!ALLOWED_STATUSES.has(status)) {
    const error = new Error('Only draft or ready_for_review status is allowed from this endpoint');
    error.status = 400;
    throw error;
  }
  const values = {};
  for (const field of MONEY_FIELDS) values[field] = cleanAmount(body[field], field);
  const regime = body.tax_regime || 'new';
  if (!['old', 'new', 'undecided'].includes(regime)) {
    const error = new Error('tax_regime must be old, new or undecided');
    error.status = 400;
    throw error;
  }
  return { financialYear, assessmentYear, status, regime, values,
    notes: body.notes ? String(body.notes).slice(0, 4000) : null };
}

const SELECT = `id, financial_year, assessment_year, tax_regime, status,
  salary_income, house_property_income, business_income, capital_gains_income,
  other_income, section_80c, section_80d, other_deductions, tax_paid_tds,
  tax_paid_advance, tax_paid_self_assessment, notes, created_at, updated_at`;

router.get('/', asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT ${SELECT} FROM individual_tax_returns WHERE user_id = $1 ORDER BY updated_at DESC`,
    [req.user.id]
  );
  res.json({ returns: rows });
}));

router.post('/', asyncHandler(async (req, res) => {
  const p = validatePayload(req.body);
  const vals = p.values;
  const { rows } = await query(
    `INSERT INTO individual_tax_returns
      (user_id, financial_year, assessment_year, tax_regime, status,
       salary_income, house_property_income, business_income, capital_gains_income,
       other_income, section_80c, section_80d, other_deductions, tax_paid_tds,
       tax_paid_advance, tax_paid_self_assessment, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
     RETURNING ${SELECT}`,
    [req.user.id, p.financialYear, p.assessmentYear, p.regime, p.status,
     vals.salary_income, vals.house_property_income, vals.business_income,
     vals.capital_gains_income, vals.other_income, vals.section_80c, vals.section_80d,
     vals.other_deductions, vals.tax_paid_tds, vals.tax_paid_advance,
     vals.tax_paid_self_assessment, p.notes]
  );
  res.status(201).json({ tax_return: rows[0] });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT ${SELECT} FROM individual_tax_returns WHERE id = $1 AND user_id = $2`,
    [req.params.id, req.user.id]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Tax return not found' });
  res.json({ tax_return: rows[0] });
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const p = validatePayload(req.body);
  const v = p.values;
  const { rows } = await query(
    `UPDATE individual_tax_returns SET
      financial_year=$1, assessment_year=$2, tax_regime=$3, status=$4,
      salary_income=$5, house_property_income=$6, business_income=$7,
      capital_gains_income=$8, other_income=$9, section_80c=$10, section_80d=$11,
      other_deductions=$12, tax_paid_tds=$13, tax_paid_advance=$14,
      tax_paid_self_assessment=$15, notes=$16, updated_at=now()
     WHERE id=$17 AND user_id=$18 RETURNING ${SELECT}`,
    [p.financialYear,p.assessmentYear,p.regime,p.status,v.salary_income,
     v.house_property_income,v.business_income,v.capital_gains_income,v.other_income,
     v.section_80c,v.section_80d,v.other_deductions,v.tax_paid_tds,
     v.tax_paid_advance,v.tax_paid_self_assessment,p.notes,req.params.id,req.user.id]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Tax return not found' });
  res.json({ tax_return: rows[0] });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const { rowCount } = await query(
    `DELETE FROM individual_tax_returns WHERE id=$1 AND user_id=$2 AND status='draft'`,
    [req.params.id, req.user.id]
  );
  if (!rowCount) return res.status(404).json({ error: 'Draft not found; only drafts can be deleted' });
  res.json({ ok: true });
}));

export default router;
