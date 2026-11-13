import { useEffect, useState } from 'react';
import { api, formatDateTime } from '../api';

const blank = { itr_form:'ITR-1', assessee_type:'individual', pan:'', financial_year:'2025-26', assessment_year:'2026-27', return_data:'{}', taxpayer_notes:'' };
const forms = ['ITR-1','ITR-2','ITR-3','ITR-4','ITR-5','ITR-6','ITR-7'];
const assessee = [ ['individual','Individual'],['HUF','HUF'],['proprietorship','Proprietorship'],['partnership_firm','Partnership firm'],['LLP','LLP'],['company','Company'],['AOP','AOP'],['BOI','BOI'],['trust','Trust / institution'],['other','Other'] ];
export default function TaxAgent(){
 const [form,setForm]=useState(blank),[items,setItems]=useState([]),[active,setActive]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[validation,setValidation]=useState(null);
 const update=(k,v)=>setForm(x=>({...x,[k]:v}));
 const load=async()=>{try{const d=await api('/tax-agent/returns');setItems(d.returns||[]);}catch(e){setError(e.message);}};
 useEffect(()=>{load();},[]);
 const newDraft=()=>{setActive(null);setForm(blank);setValidation(null);setError('');setNotice('');};
 const open=async id=>{setError('');setNotice('');setValidation(null);try{const d=await api(`/tax-agent/returns/${id}`);const r=d.tax_return;setActive(r.id);setForm({...blank,...r,pan:'',return_data:JSON.stringify(r.return_data||{},null,2)});setValidation(r.validation_results||[]);}catch(e){setError(e.message);}};
 const save=async e=>{e.preventDefault();setBusy(true);setError('');setNotice('');try{let data;try{data=JSON.parse(form.return_data||'{}');}catch{throw new Error('Return data must be valid JSON.');}if(!data||Array.isArray(data)||typeof data!=='object')throw new Error('Return data must be a JSON object.');const payload={...form,return_data:data};const d=await api(active?`/tax-agent/returns/${active}`:'/tax-agent/returns',{method:active?'PUT':'POST',body:payload});setActive(d.tax_return.id);setForm(x=>({...x,return_data:JSON.stringify(d.tax_return.return_data,null,2)}));setNotice('Return workspace saved.');await load();}catch(e){setError(e.message);}finally{setBusy(false);}};
 const runValidation=async()=>{setBusy(true);setError('');try{const d=await api(`/tax-agent/returns/${active}/validate`,{method:'POST',body:{}});setValidation(d.validation.issues);setNotice(d.validation.passed?'Structural checks passed. Official tax validation is still required.':'Please resolve the listed issues.');await load();}catch(e){setError(e.message);}finally{setBusy(false);}};
 const approve=async()=>{if(!window.confirm('Approve this prepared return for filing workflow? This records approval only and does not submit it to the Income Tax Department.'))return;setBusy(true);try{await api(`/tax-agent/returns/${active}/approve`,{method:'POST',body:{}});setNotice('Taxpayer approval recorded. No return has been submitted.');await open(active);await load();}catch(e){setError(e.message);}finally{setBusy(false);}};
 return <main className="container page">
  <div className="page-head"><h1>AI Income Tax Filing Agent</h1><p>Prepare and review income-tax return workspaces for individuals and business taxpayers. The taxpayer controls final approval.</p></div>
  <div className="alert alert-info">Security: never enter your Income Tax portal password or OTP here. This workspace currently saves preparation data and performs basic structural checks; it does not calculate final tax or submit returns.</div>
  {error&&<div className="alert alert-error">{error}</div>}{notice&&<div className="alert alert-success">{notice}</div>}
  <section className="card" style={{marginBottom:20}}>
   <div className="row-between"><h2>{active?`Return workspace #${active}`:'Start a tax return'}</h2><button type="button" className="btn btn-outline btn-sm" onClick={newDraft}>New return</button></div>
   <form onSubmit={save}>
    <div className="form-grid">
     <label>ITR form<select value={form.itr_form} onChange={e=>update('itr_form',e.target.value)}>{forms.map(x=><option key={x}>{x}</option>)}</select></label>
     <label>Assessee type<select value={form.assessee_type} onChange={e=>update('assessee_type',e.target.value)}>{assessee.map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></label>
     <label>PAN (re-enter when editing)<input required maxLength="10" pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]" value={form.pan} onChange={e=>update('pan',e.target.value.toUpperCase())} placeholder="ABCDE1234F" /></label>
     <label>Financial year<input required value={form.financial_year} onChange={e=>update('financial_year',e.target.value)} pattern="20[0-9]{2}-[0-9]{2}" /></label>
     <label>Assessment year<input required value={form.assessment_year} onChange={e=>update('assessment_year',e.target.value)} pattern="20[0-9]{2}-[0-9]{2}" /></label>
    </div>
    <label className="mt-2">Return data (JSON working paper)<textarea rows="10" spellCheck="false" value={form.return_data} onChange={e=>update('return_data',e.target.value)} /></label>
    <label className="mt-2">Taxpayer notes<textarea rows="3" maxLength="8000" value={form.taxpayer_notes} onChange={e=>update('taxpayer_notes',e.target.value)} /></label>
    <div className="row mt-2"><button className="btn" disabled={busy}>{busy?'Please wait…':'Save return workspace'}</button>{active&&<button type="button" className="btn btn-outline" disabled={busy} onClick={runValidation}>Run structural checks</button>}{active&&<button type="button" className="btn btn-outline" disabled={busy||!validation||validation.length>0} onClick={approve}>Taxpayer approve</button>}</div>
   </form>
   {validation&&<div className="mt-2"><h3>Validation results</h3>{validation.length===0?<p className="muted">No structural errors found. This is not a CBDT schema validation.</p>:validation.map((x,i)=><div className="alert alert-error" key={i}>{x.code}: {x.message}</div>)}</div>}
  </section>
  <section className="card"><h2>My tax return workspaces</h2>{items.length===0?<p className="muted">No returns created yet.</p>:<div className="table-wrap"><table className="table"><thead><tr><th>ITR</th><th>Assessee</th><th>PAN</th><th>AY</th><th>Status</th><th>Updated</th><th></th></tr></thead><tbody>{items.map(r=><tr key={r.id}><td>{r.itr_form}</td><td>{r.assessee_type}</td><td>{r.pan}</td><td>{r.assessment_year}</td><td>{r.status}</td><td>{formatDateTime(r.updated_at)}</td><td><button className="btn btn-outline btn-sm" onClick={()=>open(r.id)}>Open</button></td></tr>)}</tbody></table></div>}</section>
 </main>;
}
