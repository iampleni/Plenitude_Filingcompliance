import { useEffect, useState } from 'react';
import { api, formatDate, inr } from '../api';

const emptyForm = {
  financial_year: '2025-26', assessment_year: '2026-27', tax_regime: 'undecided', status: 'draft',
  salary_income: '0', house_property_income: '0', business_income: '0',
  capital_gains_income: '0', other_income: '0', section_80c: '0', section_80d: '0',
  other_deductions: '0', tax_paid_tds: '0', tax_paid_advance: '0',
  tax_paid_self_assessment: '0', notes: ''
};
const moneyFields = [
  ['salary_income', 'Salary income'], ['house_property_income', 'Income from house property'],
  ['business_income', 'Business / professional income'], ['capital_gains_income', 'Capital gains'],
  ['other_income', 'Other income'], ['section_80c', 'Section 80C claims'],
  ['section_80d', 'Section 80D claims'], ['other_deductions', 'Other deductions'],
  ['tax_paid_tds', 'TDS paid'], ['tax_paid_advance', 'Advance tax paid'],
  ['tax_paid_self_assessment', 'Self-assessment tax paid']
];

export default function IndividualTax() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = async () => {
    setLoading(true);
    try { const data = await api('/individual-tax/returns'); setItems(data.returns || []); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const update = (key, value) => setForm((old) => ({ ...old, [key]: value }));
  const startNew = () => { setEditing(null); setForm(emptyForm); setError(''); setMessage(''); };
  const edit = (item) => {
    setEditing(item.id);
    const next = { ...emptyForm };
    for (const key of Object.keys(next)) if (item[key] !== undefined && item[key] !== null) next[key] = String(item[key]);
    setForm(next); setError(''); setMessage('');
  };
  const save = async (event) => {
    event.preventDefault(); setSaving(true); setError(''); setMessage('');
    try {
      const payload = { ...form };
      for (const [key] of moneyFields) payload[key] = Number(payload[key] || 0);
      const result = await api(editing ? `/individual-tax/returns/${editing}` : '/individual-tax/returns', {
        method: editing ? 'PUT' : 'POST', body: payload
      });
      setMessage(`Draft ${editing ? 'updated' : 'created'} successfully.`);
      setEditing(result.tax_return.id); await load();
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  };
  const remove = async (id) => {
    if (!window.confirm('Delete this draft? This cannot be undone.')) return;
    try { await api(`/individual-tax/returns/${id}`, { method: 'DELETE' }); await load(); }
    catch (e) { setError(e.message); }
  };

  return <div className="container page">
    <div className="page-head">
      <h1>Individual income-tax returns</h1>
      <p>Create and manage individual tax-return working papers. This first release saves source information; it does not calculate final tax or submit returns.</p>
    </div>
    {error && <div className="alert alert-error">{error}</div>}
    {message && <div className="alert alert-success">{message}</div>}
    <div className="card" style={{ marginBottom: 20 }}>
      <div className="row-between"><h2>{editing ? 'Edit tax-return draft' : 'Start an individual return'}</h2>
        {editing && <button type="button" className="btn btn-outline btn-sm" onClick={startNew}>New draft</button>}</div>
      <form onSubmit={save}>
        <div className="form-grid">
          <label>Financial year<input required value={form.financial_year} onChange={e => update('financial_year', e.target.value)} placeholder="2025-26" pattern="20[0-9]{2}-[0-9]{2}" /></label>
          <label>Assessment year<input required value={form.assessment_year} onChange={e => update('assessment_year', e.target.value)} placeholder="2026-27" pattern="20[0-9]{2}-[0-9]{2}" /></label>
          <label>Preferred tax regime<select value={form.tax_regime} onChange={e => update('tax_regime', e.target.value)}><option value="undecided">Undecided</option><option value="new">New regime</option><option value="old">Old regime</option></select></label>
        </div>
        <h3 className="mt-2">Income and tax-payment information (₹)</h3>
        <div className="form-grid">
          {moneyFields.map(([key, label]) => <label key={key}>{label}<input type="number" min="0" step="0.01" value={form[key]} onChange={e => update(key, e.target.value)} /></label>)}
        </div>
        <label className="mt-2">Notes<textarea rows="3" maxLength="4000" value={form.notes} onChange={e => update('notes', e.target.value)} placeholder="Add notes for your own reference or CA review" /></label>
        <div className="row mt-2"><button className="btn" disabled={saving}>{saving ? 'Saving…' : editing ? 'Update draft' : 'Save draft'}</button>
          {editing && <button type="button" className="btn btn-outline" onClick={() => remove(editing)}>Delete draft</button>}</div>
      </form>
    </div>
    <div className="card">
      <h2>My individual tax returns</h2>
      {loading ? <p className="muted">Loading…</p> : items.length === 0 ? <p className="muted">No individual tax-return drafts yet.</p> : <div className="table-wrap"><table className="table">
        <thead><tr><th>Financial year</th><th>Assessment year</th><th>Regime</th><th>Status</th><th>Income entered</th><th>Updated</th><th></th></tr></thead>
        <tbody>{items.map(item => {
          const income = ['salary_income','house_property_income','business_income','capital_gains_income','other_income'].reduce((sum,k)=>sum+Number(item[k]||0),0);
          return <tr key={item.id}><td>{item.financial_year}</td><td>{item.assessment_year}</td><td>{item.tax_regime}</td><td>{item.status}</td><td>{inr(income)}</td><td>{formatDate(item.updated_at)}</td><td><button className="btn btn-outline btn-sm" onClick={() => edit(item)}>Open</button></td></tr>;
        })}</tbody>
      </table></div>}
    </div>
    <p className="muted small mt-2">Tax amounts entered here are working-paper data only. Final taxable income, deductions, tax, rebate, cess, interest and filing eligibility must be computed using a verified assessment-year-specific ruleset and reviewed before filing.</p>
  </div>;
}
