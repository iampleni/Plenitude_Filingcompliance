import { Router } from 'express';
import { createCipheriv, randomBytes, createHash } from 'node:crypto';
import { query } from '../db.js';
import { asyncHandler, authRequired } from '../utils.js';

const router = Router();
router.use(authRequired);
const FORMS = new Set(['ITR-1','ITR-2','ITR-3','ITR-4','ITR-5','ITR-6','ITR-7']);
const ASSESSEE = new Set(['individual','HUF','proprietorship','partnership_firm','LLP','company','AOP','BOI','trust','other']);
const STATUSES = new Set(['draft','prepared','needs_review','taxpayer_approved']);
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
function encryptPan(pan) {
 const secret = process.env.TAX_DATA_ENCRYPTION_KEY;
 if (!secret || secret.length < 32) throw bad('Server tax-data encryption key is not configured', 503);
 const key = createHash('sha256').update(secret).digest();
 const iv = randomBytes(12);
 const cipher = createCipheriv('aes-256-gcm', key, iv);
 const encrypted = Buffer.concat([cipher.update(pan, 'utf8'), cipher.final()]);
 return [iv.toString('hex'), cipher.getAuthTag().toString('hex'), encrypted.toString('hex')].join(':');
}
const safeJson = (v) => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const bad = (message, status=400) => Object.assign(new Error(message), { status });

function validate(body, partial=false) {
  const p = body || {};
  const form = String(p.itr_form || '');
  const assessee = String(p.assessee_type || '');
  const pan = String(p.pan || '').trim().toUpperCase();
  const fy = String(p.financial_year || '');
  const ay = String(p.assessment_year || '');
  if (!partial || p.itr_form !== undefined) if (!FORMS.has(form)) throw bad('itr_form must be one of ITR-1 through ITR-7');
  if (!partial || p.assessee_type !== undefined) if (!ASSESSEE.has(assessee)) throw bad('Select a valid assessee type');
  if (!partial || p.pan !== undefined) if (!PAN_RE.test(pan)) throw bad('Enter a valid PAN format (ABCDE1234F)');
  if (!partial || p.financial_year !== undefined) if (!/^20\d{2}-\d{2}$/.test(fy)) throw bad('financial_year must use YYYY-YY format');
  if (!partial || p.assessment_year !== undefined) if (!/^20\d{2}-\d{2}$/.test(ay)) throw bad('assessment_year must use YYYY-YY format');
  const data = p.return_data === undefined ? {} : safeJson(p.return_data);
  if (p.return_data !== undefined && (typeof p.return_data !== 'object' || Array.isArray(p.return_data) || p.return_data === null)) throw bad('return_data must be a JSON object');
  return { form, assessee, pan, fy, ay, data, notes: String(p.taxpayer_notes || '').slice(0,8000) };
}

const COLUMNS = `id, itr_form, assessee_type, pan_masked AS pan, financial_year, assessment_year, status,
 return_data, validation_results, ai_preparation_notes, taxpayer_notes, taxpayer_approved_at,
 created_at, updated_at`;

router.get('/', asyncHandler(async (req,res) => {
 const { rows } = await query(`SELECT ${COLUMNS} FROM tax_agent_returns WHERE user_id=$1 ORDER BY updated_at DESC`, [req.user.id]);
 res.json({ returns: rows });
}));

router.post('/', asyncHandler(async (req,res) => {
 const p=validate(req.body);
 const { rows }=await query(`INSERT INTO tax_agent_returns
 (user_id,itr_form,assessee_type,pan_ciphertext,pan_masked,financial_year,assessment_year,return_data,taxpayer_notes)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9) RETURNING ${COLUMNS}`,
 [req.user.id,p.form,p.assessee,encryptPan(p.pan),`${p.pan.slice(0,5)}****${p.pan.slice(-1)}`,p.fy,p.ay,JSON.stringify(p.data),p.notes]);
 res.status(201).json({ tax_return: rows[0] });
}));

router.get('/:id', asyncHandler(async(req,res)=>{
 const { rows }=await query(`SELECT ${COLUMNS} FROM tax_agent_returns WHERE id=$1 AND user_id=$2`,[req.params.id,req.user.id]);
 if(!rows[0]) throw bad('Tax return not found',404);
 res.json({tax_return:rows[0]});
}));

router.put('/:id', asyncHandler(async(req,res)=>{
 const p=validate(req.body);
 const { rows }=await query(`UPDATE tax_agent_returns SET itr_form=$1,assessee_type=$2,pan_ciphertext=$3,pan_masked=$4,financial_year=$5,
 assessment_year=$6,return_data=$7::jsonb,taxpayer_notes=$8,status='draft',validation_results='[]'::jsonb,
 taxpayer_approved_at=NULL,updated_at=now() WHERE id=$9 AND user_id=$10 AND status <> 'taxpayer_approved' RETURNING ${COLUMNS}`,
 [p.form,p.assessee,encryptPan(p.pan),`${p.pan.slice(0,5)}****${p.pan.slice(-1)}`,p.fy,p.ay,JSON.stringify(p.data),p.notes,req.params.id,req.user.id]);
 if(!rows[0]) throw bad('Return not found or already approved; approved returns must be reopened by an authorized reviewer',409);
 res.json({tax_return:rows[0]});
}));

// Initial structural checks only. Assessment-year rules and official ITR schemas must be loaded before production validation.
router.post('/:id/validate', asyncHandler(async(req,res)=>{
 const { rows }=await query(`SELECT * FROM tax_agent_returns WHERE id=$1 AND user_id=$2`,[req.params.id,req.user.id]);
 const r=rows[0]; if(!r) throw bad('Tax return not found',404);
 const issues=[];
 if(!r.pan_masked || !/^[A-Z]{5}\*{4}[A-Z]$/.test(r.pan_masked)) issues.push({code:'PAN_FORMAT',severity:'error',message:'Stored PAN mask is invalid'});
 if(!FORMS.has(r.itr_form)) issues.push({code:'ITR_FORM',severity:'error',message:'Unsupported ITR form'});
 if(!r.return_data || typeof r.return_data !== 'object') issues.push({code:'RETURN_DATA',severity:'error',message:'Return data must be an object'});
 const status=issues.some(x=>x.severity==='error')?'needs_review':'prepared';
 const { rows: updated }=await query(`UPDATE tax_agent_returns SET validation_results=$1::jsonb,status=$2,updated_at=now()
 WHERE id=$3 AND user_id=$4 RETURNING ${COLUMNS}`,[JSON.stringify(issues),status,req.params.id,req.user.id]);
 res.json({tax_return:updated[0],validation:{passed:issues.length===0,issues,scope:'Structural checks only; not an official CBDT schema or tax-law validation.'}});
}));

router.post('/:id/approve', asyncHandler(async(req,res)=>{
 const { rows }=await query(`UPDATE tax_agent_returns SET status='taxpayer_approved',taxpayer_approved_at=now(),updated_at=now()
 WHERE id=$1 AND user_id=$2 AND status='prepared' AND jsonb_array_length(validation_results)=0 RETURNING ${COLUMNS}`,[req.params.id,req.user.id]);
 if(!rows[0]) throw bad('Run validation successfully and resolve all errors before taxpayer approval',409);
 res.json({tax_return:rows[0],message:'Taxpayer approval recorded. This does not submit the return to the Income Tax Department.'});
}));

export default router;
