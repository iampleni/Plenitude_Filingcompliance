import { useEffect, useState } from 'react';
import { api, inr } from '../api';

const EMPTY = {
  assessment_year: '',
  age: 30,
  salary_income: '',
  house_property_income: '',
  business_income: '',
  short_term_capital_gains: '',
  other_income: '',
  deduction_80c: '',
  deduction_80d: '',
  deduction_80tta: '',
  deduction_80g: '',
  other_deductions: '',
  tds: '',
  advance_tax: '',
};

const NUMERIC_FIELDS = [
  'age',
  'salary_income',
  'house_property_income',
  'business_income',
  'short_term_capital_gains',
  'other_income',
  'deduction_80c',
  'deduction_80d',
  'deduction_80tta',
  'deduction_80g',
  'other_deductions',
  'tds',
  'advance_tax',
];

function RegimeCard({ title, data, recommended }) {
  return (
    <div className={`card regime-card ${recommended ? 'regime-best' : ''}`}>
      <div className="row-between">
        <h3>{title}</h3>
        {recommended && <span className="badge badge-ok">Recommended</span>}
      </div>

      <table className="table mt-1">
        <tbody>
          <tr><td>Gross total income</td><td>{inr(data.gross_total_income)}</td></tr>
          <tr><td>Standard deduction</td><td>− {inr(data.standard_deduction)}</td></tr>
          <tr><td>Chapter VI-A deductions</td><td>− {inr(data.deductions)}</td></tr>
          <tr><td><strong>Taxable income</strong></td><td><strong>{inr(data.taxable_income)}</strong></td></tr>
          <tr><td>Tax before rebate</td><td>{inr(data.tax_before_rebate)}</td></tr>
          <tr><td>Rebate u/s 87A</td><td>− {inr(data.rebate_87a)}</td></tr>
          <tr><td>Surcharge{data.surcharge_rate_percent ? ` (${data.surcharge_rate_percent}%)` : ''}</td><td>{inr(data.surcharge)}</td></tr>
          <tr><td>Health &amp; education cess (4%)</td><td>{inr(data.cess)}</td></tr>
          <tr className="total-row"><td><strong>Total tax</strong></td><td><strong>{inr(data.total_tax)}</strong></td></tr>
        </tbody>
      </table>

      {data.slab_breakdown?.length > 0 && (
        <details className="mt-1">
          <summary className="small muted">Slab-wise working</summary>
          <table className="table mt-1">
            <thead><tr><th>Slab</th><th>Rate</th><th>Amount</th><th>Tax</th></tr></thead>
            <tbody>
              {data.slab_breakdown.map((s, i) => (
                <tr key={i}>
                  <td>
                    {s.to === null
                      ? `Above ${inr(s.from)}`
                      : `${inr(s.from)} – ${inr(s.to)}`}
                  </td>
                  <td>{s.rate}%</td>
                  <td>{inr(s.taxable_amount)}</td>
                  <td>{inr(s.tax)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </div>
  );
}

export default function TaxCalculator() {
  const [years, setYears] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api('/tax/years', { auth: false })
      .then((d) => {
        setYears(d.years);
        setForm((f) => ({ ...f, assessment_year: d.years.at(-1)?.ay || '' }));
      })
      .catch(() => {});
  }, []);

  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value });
    setSaved(false);
  };

  const payload = () => {
    const out = { assessment_year: form.assessment_year };
    for (const key of NUMERIC_FIELDS) out[key] = Number(form[key]) || 0;
    return out;
  };

  const compute = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { result } = await api('/tax/compute', { method: 'POST', body: payload() });
      setResult(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setError('');
    try {
      const { result } = await api('/tax/computations', { method: 'POST', body: payload() });
      setResult(result);
      setSaved(true);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container page">
      <div className="page-head">
        <h1>Tax calculator</h1>
        <p>Estimate your income tax and compare the old and new regimes across assessment years.</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={compute} className="card">
        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <div className="field">
            <label>Assessment year</label>
            <select value={form.assessment_year} onChange={set('assessment_year')} required>
              {years.map((y) => <option key={y.ay} value={y.ay}>{y.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Age (for old-regime exemption)</label>
            <input type="number" min="0" value={form.age} onChange={set('age')} />
          </div>
        </div>

        <h3 className="mt-2">Income</h3>
        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <div className="field"><label>Salary (gross)</label><input type="number" min="0" value={form.salary_income} onChange={set('salary_income')} placeholder="0" /></div>
          <div className="field"><label>House property income (net)</label><input type="number" value={form.house_property_income} onChange={set('house_property_income')} placeholder="0" /></div>
          <div className="field"><label>Business / professional income</label><input type="number" min="0" value={form.business_income} onChange={set('business_income')} placeholder="0" /></div>
          <div className="field"><label>Short-term capital gains (slab rate)</label><input type="number" min="0" value={form.short_term_capital_gains} onChange={set('short_term_capital_gains')} placeholder="0" /></div>
          <div className="field"><label>Other income (interest etc.)</label><input type="number" min="0" value={form.other_income} onChange={set('other_income')} placeholder="0" /></div>
        </div>

        <h3 className="mt-2">Deductions (old regime only)</h3>
        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <div className="field"><label>80C (max ₹1.5L)</label><input type="number" min="0" value={form.deduction_80c} onChange={set('deduction_80c')} placeholder="0" /></div>
          <div className="field"><label>80D — health insurance (max ₹25k)</label><input type="number" min="0" value={form.deduction_80d} onChange={set('deduction_80d')} placeholder="0" /></div>
          <div className="field"><label>80TTA — savings interest (max ₹10k)</label><input type="number" min="0" value={form.deduction_80tta} onChange={set('deduction_80tta')} placeholder="0" /></div>
          <div className="field"><label>80G — donations</label><input type="number" min="0" value={form.deduction_80g} onChange={set('deduction_80g')} placeholder="0" /></div>
          <div className="field"><label>Other deductions</label><input type="number" min="0" value={form.other_deductions} onChange={set('other_deductions')} placeholder="0" /></div>
        </div>

        <h3 className="mt-2">Taxes already paid</h3>
        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <div className="field"><label>TDS / TCS</label><input type="number" min="0" value={form.tds} onChange={set('tds')} placeholder="0" /></div>
          <div className="field"><label>Advance tax paid</label><input type="number" min="0" value={form.advance_tax} onChange={set('advance_tax')} placeholder="0" /></div>
        </div>

        <div className="row mt-1">
          <button className="btn" disabled={busy}>{busy ? 'Computing…' : 'Compute tax'}</button>
          {result && <button type="button" className="btn-outline btn" onClick={save}>{saved ? 'Saved ✓' : 'Save computation'}</button>}
        </div>
      </form>

      {result && (
        <>
          <div className="grid mt-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
            <div className="stat"><div className="label">Recommended regime</div><div className="value" style={{ textTransform: 'capitalize' }}>{result.recommended_regime}</div></div>
            <div className="stat"><div className="label">You save</div><div className="value">{inr(result.savings)}</div></div>
            <div className="stat"><div className="label">Taxes already paid</div><div className="value">{inr(result.taxes_paid)}</div></div>
            <div className="stat">
              <div className="label">{result.balance_payable >= 0 ? 'Balance payable' : 'Refund due'}</div>
              <div className="value">{inr(Math.abs(result.balance_payable))}</div>
            </div>
          </div>

          <div className="grid mt-2" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <RegimeCard title="Old regime" data={result.old_regime} recommended={result.recommended_regime === 'old'} />
            <RegimeCard title="New regime" data={result.new_regime} recommended={result.recommended_regime === 'new'} />
          </div>

          <p className="muted small mt-2">{result.disclaimer}</p>
        </>
      )}
    </div>
  );
}
