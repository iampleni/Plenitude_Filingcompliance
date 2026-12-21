import { Router } from 'express';
import { query } from '../db.js';
import { asyncHandler, authRequired } from '../utils.js';
import { computeTax, AY_ORDER, RULES } from '../tax/engine.js';

const router = Router();

/** GET /api/tax/years — supported assessment years (public). */
router.get('/years', (req, res) => {
  res.json({
    years: AY_ORDER.map((ay) => ({ ay, label: RULES[ay].label })),
  });
});

router.use(authRequired);

/** POST /api/tax/compute — compute and compare both regimes. */
router.post(
  '/compute',
  asyncHandler(async (req, res) => {
    const result = computeTax(req.body || {});
    return res.json({ result });
  })
);

/** POST /api/tax/computations — compute and save to the client's history. */
router.post(
  '/computations',
  asyncHandler(async (req, res) => {
    const input = req.body || {};
    const result = computeTax(input);
    const { rows } = await query(
      `INSERT INTO tax_computations (user_id, assessment_year, input, result)
       VALUES ($1, $2, $3, $4)
       RETURNING id, assessment_year, created_at`,
      [req.user.id, result.assessment_year, input, result]
    );
    return res.status(201).json({ computation: rows[0], result });
  })
);

/** GET /api/tax/computations — my saved computations. */
router.get(
  '/computations',
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      `SELECT id, assessment_year, input, result, created_at
       FROM tax_computations WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );
    return res.json({ computations: rows });
  })
);

/** DELETE /api/tax/computations/:id */
router.delete(
  '/computations/:id',
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      'DELETE FROM tax_computations WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Computation not found' });
    return res.json({ success: true });
  })
);

export default router;
