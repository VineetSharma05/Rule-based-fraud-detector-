import React, { useState, useRef } from 'react';
import axios from 'axios';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  Title, Tooltip, Legend, ArcElement,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import './App.css';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

const API = 'http://localhost:5000/api';

const STATUS_COLOR = { SAFE: '#22d3a0', SUSPICIOUS: '#f5a623', HIGH_RISK: '#f97316', BLOCK: '#f43f5e' };
const STATUS_BG    = { SAFE: 'rgba(34,211,160,0.12)', SUSPICIOUS: 'rgba(245,166,35,0.12)', HIGH_RISK: 'rgba(249,115,22,0.12)', BLOCK: 'rgba(244,63,94,0.12)' };

const RULES_INFO = [
  { id:'R01', name:'Amount Tier',          reason:'HIGH_AMOUNT',       desc:'₹0–5k +0 | ₹5k–10k +10 | ₹10k–25k +20 | ₹25k+ +30', max:30 },
  { id:'R02', name:'New Merchant',         reason:'NEW_MERCHANT',      desc:'Known +0 | First-time +10 | First-time >₹10k +20', max:20 },
  { id:'R03', name:'Velocity (5 min)',     reason:'HIGH_VELOCITY',     desc:'1–3 txns +0 | 4–6 +10 | 7–10 +20 | >10 +35', max:35 },
  { id:'R04', name:'Unusual Hour',         reason:'UNUSUAL_HOUR',      desc:'6AM–11PM +0 | 11PM–1AM +5 | 1AM–5AM +15', max:15 },
  { id:'R05', name:'Device Trust',         reason:'NEW_DEVICE',        desc:'Known +0 | New +10 | New+NewMerchant +25', max:25 },
  { id:'R06', name:'Location Anomaly',     reason:'LOCATION_ANOMALY',  desc:'Same city +0 | Plausible travel +5 | Impossible +20', max:20 },
  { id:'R07', name:'Amount Spike',         reason:'AMOUNT_SPIKE',      desc:'≤2x avg +0 | 2–4x +10 | >4x +20', max:20 },
  { id:'R08', name:'Repeated Amount',      reason:'REPEATED_PATTERN',  desc:'Same amount 2x in 10 min +10 | 3+ times +20', max:20 },
  { id:'R09', name:'Merchant Blacklist',   reason:'BLACKLISTED_PAYEE', desc:'Blacklisted merchant → +50 instant', max:50 },
  { id:'R10', name:'Merchant Burst',       reason:'MERCHANT_BURST',    desc:'2 new merchants/5min +10 | 3+ +20', max:20 },
];

function ScoreBadge({ status, score }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:10 }}>
      <div style={{
        width:56, height:56, borderRadius:'50%',
        background: STATUS_BG[status],
        border: `2px solid ${STATUS_COLOR[status]}`,
        display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
      }}>
        <span style={{ fontSize:18, fontWeight:600, color: STATUS_COLOR[status], lineHeight:1 }}>{score}</span>
        <span style={{ fontSize:9, color: STATUS_COLOR[status], opacity:0.7 }}>/100</span>
      </div>
      <span style={{
        padding:'4px 12px', borderRadius:20, fontSize:12, fontWeight:600,
        background: STATUS_BG[status], color: STATUS_COLOR[status],
      }}>{status.replace('_',' ')}</span>
    </div>
  );
}

function RuleRow({ r }) {
  return (
    <div style={{ display:'flex', alignItems:'flex-start', gap:12, padding:'10px 0', borderBottom:'1px solid var(--border)' }}>
      <span style={{
        minWidth:40, textAlign:'center', padding:'3px 8px', borderRadius:6,
        fontSize:12, fontWeight:600, background:'rgba(244,63,94,0.12)', color:'#f43f5e',
      }}>+{r.score}</span>
      <div>
        <div style={{ fontWeight:500, fontSize:13 }}>{r.rule_id} — {r.rule_name}</div>
        <div style={{ fontSize:12, color:'var(--text2)', marginTop:2 }}>
          {r.detail} ·{' '}
          <code style={{ fontFamily:'var(--mono)', fontSize:11, color:'var(--text3)' }}>{r.reason_code}</code>
        </div>
      </div>
    </div>
  );
}

function EvaluateTab({ onResult }) {
  const [form, setForm] = useState({
    payer_id:'U1001', payee_id:'merchant_new', amount:18000,
    device_id:'D_unknown_99', location:'Delhi',
    timestamp: new Date().toISOString().slice(0,16),
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  async function submit() {
    setLoading(true); setError('');
    try {
      const { data } = await axios.post(`${API}/evaluate`, { ...form, amount: parseFloat(form.amount) });
      setResult(data);
      onResult(data);
    } catch(e) {
      setError(e.response?.data?.error || 'Could not connect to backend. Is it running on port 5000?');
    }
    setLoading(false);
  }

  const scoreWidth = result ? `${result.risk_score}%` : '0%';
  const scoreColor = result ? STATUS_COLOR[result.status] : '#22d3a0';

  return (
    <div>
      <div className="card" style={{ marginBottom:16 }}>
        <div className="card-title">Transaction details</div>
        <div className="form-grid">
          {[
            ['Payer ID','payer_id','text','U1001'],
            ['Payee / Merchant ID','payee_id','text','merchant_new'],
            ['Amount (₹)','amount','number','18000'],
            ['Device ID','device_id','text','D_unknown_99'],
            ['City','location','text','Delhi'],
            ['Timestamp','timestamp','datetime-local',''],
          ].map(([label,key,type,ph]) => (
            <div className="field" key={key}>
              <label>{label}</label>
              <input type={type} value={form[key]} onChange={set(key)} placeholder={ph} />
            </div>
          ))}
        </div>
        {error && <div className="error-msg">{error}</div>}
        <button className="btn-primary" onClick={submit} disabled={loading}>
          {loading ? 'Evaluating...' : '🔍 Evaluate Transaction'}
        </button>
      </div>

      {result && (
        <div className="card result-card">
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
            <ScoreBadge status={result.status} score={result.risk_score} />
            <span style={{ fontSize:12, color:'var(--text2)' }}>
              {result.rules_detail.length} rule{result.rules_detail.length !== 1 ? 's' : ''} triggered
            </span>
          </div>

          <div style={{ marginBottom:16 }}>
            <div style={{ height:8, background:'var(--surface2)', borderRadius:4, overflow:'hidden' }}>
              <div style={{ height:'100%', width:scoreWidth, background:scoreColor, borderRadius:4, transition:'width 0.6s ease' }} />
            </div>
            <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, color:'var(--text3)', marginTop:4 }}>
              <span>0 — SAFE</span><span>25 — SUSPICIOUS</span><span>50 — HIGH RISK</span><span>75 — BLOCK</span>
            </div>
          </div>

          {result.rules_detail.length === 0 ? (
            <div style={{ color:'var(--safe)', fontSize:13 }}>✓ No rules triggered — transaction looks clean</div>
          ) : (
            <>
              <div style={{ fontSize:12, fontWeight:500, color:'var(--text2)', marginBottom:4 }}>Triggered rules</div>
              {result.rules_detail.map((r,i) => <RuleRow key={i} r={r} />)}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function HistoryTab({ history }) {
  const flagged = history.filter(t => t.status !== 'SAFE');

  function exportCSV() {
    if (flagged.length === 0) { alert('No flagged transactions to export.'); return; }
    const rows = [['payer_id','payee_id','amount','risk_score','status','reason_codes']];
    flagged.forEach(t => rows.push([t.payer_id, t.payee_id, t.amount, t.risk_score, t.status, t.reasons.join('|')]));
    const csv = rows.map(r => r.join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type:'text/csv' }));
    a.download = 'flagged_transactions.csv'; a.click();
  }

  const counts = {
    SAFE: history.filter(t=>t.status==='SAFE').length,
    SUSPICIOUS: history.filter(t=>t.status==='SUSPICIOUS').length,
    HIGH_RISK: history.filter(t=>t.status==='HIGH_RISK').length,
    BLOCK: history.filter(t=>t.status==='BLOCK').length,
  };

  const barData = {
    labels:['Safe','Suspicious','High Risk','Block'],
    datasets:[{ data:[counts.SAFE,counts.SUSPICIOUS,counts.HIGH_RISK,counts.BLOCK],
      backgroundColor:['#22d3a0','#f5a623','#f97316','#f43f5e'], borderRadius:6, borderSkipped:false }],
  };
  const donutData = {
    labels:['Safe','Suspicious','High Risk','Block'],
    datasets:[{ data:[counts.SAFE,counts.SUSPICIOUS,counts.HIGH_RISK,counts.BLOCK],
      backgroundColor:['#22d3a0','#f5a623','#f97316','#f43f5e'], borderWidth:0 }],
  };

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
        <span style={{ fontWeight:500 }}>Transaction history ({history.length})</span>
        <button className="btn-secondary" onClick={exportCSV}>⬇ Export Flagged CSV ({flagged.length})</button>
      </div>

      {history.length > 0 && (
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16 }}>
          <div className="card">
            <div className="card-title">Risk distribution</div>
            <div style={{ height:200 }}>
              <Bar data={barData} options={{ responsive:true, maintainAspectRatio:false,
                plugins:{legend:{display:false}},
                scales:{ y:{beginAtZero:true,ticks:{stepSize:1},grid:{color:'rgba(255,255,255,0.05)'},border:{color:'rgba(255,255,255,0.08)'}},
                         x:{grid:{display:false},border:{color:'rgba(255,255,255,0.08)'}} } }} />
            </div>
          </div>
          <div className="card">
            <div className="card-title">Status breakdown</div>
            <div style={{ height:200, display:'flex', alignItems:'center', justifyContent:'center' }}>
              <Doughnut data={donutData} options={{ responsive:true, maintainAspectRatio:false,
                cutout:'65%', plugins:{legend:{position:'right', labels:{color:'#8b8fa8',font:{size:12}}}} }} />
            </div>
          </div>
        </div>
      )}

      <div className="card" style={{ padding:0, overflow:'hidden' }}>
        <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
          <thead>
            <tr style={{ borderBottom:'1px solid var(--border2)' }}>
              {['Payer','Payee','Amount','Score','Status','Rules'].map(h => (
                <th key={h} style={{ padding:'10px 14px', textAlign:'left', color:'var(--text2)', fontWeight:500, fontSize:12 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {history.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign:'center', padding:'3rem', color:'var(--text3)' }}>No transactions evaluated yet</td></tr>
            ) : (
              [...history].reverse().map((t, i) => (
                <tr key={i} style={{ borderBottom:'1px solid var(--border)' }}>
                  <td style={{ padding:'10px 14px', fontFamily:'var(--mono)', fontSize:12 }}>{t.payer_id}</td>
                  <td style={{ padding:'10px 14px', fontFamily:'var(--mono)', fontSize:12 }}>{t.payee_id}</td>
                  <td style={{ padding:'10px 14px', fontWeight:500 }}>₹{t.amount?.toLocaleString('en-IN')}</td>
                  <td style={{ padding:'10px 14px', fontWeight:600, color: STATUS_COLOR[t.status] }}>{t.risk_score}</td>
                  <td style={{ padding:'10px 14px' }}>
                    <span style={{ padding:'3px 10px', borderRadius:20, fontSize:11, fontWeight:600,
                      background: STATUS_BG[t.status], color: STATUS_COLOR[t.status] }}>
                      {t.status.replace('_',' ')}
                    </span>
                  </td>
                  <td style={{ padding:'10px 14px' }}>
                    <div style={{ display:'flex', flexWrap:'wrap', gap:4 }}>
                      {t.reasons.map(r => (
                        <span key={r} style={{ fontFamily:'var(--mono)', fontSize:10, padding:'2px 6px',
                          background:'var(--surface2)', border:'1px solid var(--border)', borderRadius:4, color:'var(--text2)' }}>{r}</span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function BatchTab({ onResults }) {
  const [json, setJson] = useState(`[
  {"payer_id":"U1001","payee_id":"fraud_merchant","amount":15000,"timestamp":"2026-06-10T02:15:00","location":"Delhi","device_id":"D789"},
  {"payer_id":"U1002","payee_id":"merchant_known","amount":500,"timestamp":"2026-06-10T10:00:00","location":"Bangalore","device_id":"D100"},
  {"payer_id":"U1001","payee_id":"new_shop","amount":25500,"timestamp":"2026-06-10T02:16:00","location":"Delhi","device_id":"D789"},
  {"payer_id":"U1003","payee_id":"grocery_mart","amount":3200,"timestamp":"2026-06-10T14:30:00","location":"Mumbai","device_id":"D200"}
]`);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function runBatch() {
    setLoading(true); setError('');
    let parsed;
    try { parsed = JSON.parse(json); } catch(e) { setError('Invalid JSON: ' + e.message); setLoading(false); return; }
    try {
      const { data } = await axios.post(`${API}/evaluate/batch`, parsed);
      setResults(data);
      onResults(data);
    } catch(e) {
      setError(e.response?.data?.error || 'Backend not reachable. Is it running on port 5000?');
    }
    setLoading(false);
  }

  return (
    <div>
      <div className="card" style={{ marginBottom:16 }}>
        <div className="card-title">Paste JSON array</div>
        <textarea value={json} onChange={e => setJson(e.target.value)}
          style={{ minHeight:180, fontFamily:'var(--mono)', fontSize:12, resize:'vertical' }} />
        {error && <div className="error-msg">{error}</div>}
        <button className="btn-primary" onClick={runBatch} disabled={loading} style={{ marginTop:12 }}>
          {loading ? 'Processing...' : '▶ Run Batch'}
        </button>
      </div>

      {results.length > 0 && (
        <div className="card" style={{ padding:0, overflow:'hidden' }}>
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
            <thead>
              <tr style={{ borderBottom:'1px solid var(--border2)' }}>
                {['Payer','Payee','Amount','Score','Status','Rules'].map(h => (
                  <th key={h} style={{ padding:'10px 14px', textAlign:'left', color:'var(--text2)', fontWeight:500, fontSize:12 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {results.map((t,i) => (
                <tr key={i} style={{ borderBottom:'1px solid var(--border)' }}>
                  <td style={{ padding:'10px 14px', fontFamily:'var(--mono)', fontSize:12 }}>{t.payer_id}</td>
                  <td style={{ padding:'10px 14px', fontFamily:'var(--mono)', fontSize:12 }}>{t.payee_id}</td>
                  <td style={{ padding:'10px 14px', fontWeight:500 }}>₹{t.amount?.toLocaleString('en-IN')}</td>
                  <td style={{ padding:'10px 14px', fontWeight:600, color: STATUS_COLOR[t.status] }}>{t.risk_score}</td>
                  <td style={{ padding:'10px 14px' }}>
                    <span style={{ padding:'3px 10px', borderRadius:20, fontSize:11, fontWeight:600,
                      background: STATUS_BG[t.status], color: STATUS_COLOR[t.status] }}>
                      {t.status.replace('_',' ')}
                    </span>
                  </td>
                  <td style={{ padding:'10px 14px' }}>
                    <div style={{ display:'flex', flexWrap:'wrap', gap:4 }}>
                      {t.reasons.map(r => (
                        <span key={r} style={{ fontFamily:'var(--mono)', fontSize:10, padding:'2px 6px',
                          background:'var(--surface2)', border:'1px solid var(--border)', borderRadius:4, color:'var(--text2)' }}>{r}</span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function RulesTab() {
  return (
    <div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
        {RULES_INFO.map(r => (
          <div key={r.id} className="card rule-card">
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:8 }}>
              <div>
                <span style={{ fontSize:11, fontFamily:'var(--mono)', color:'var(--accent)', fontWeight:500 }}>{r.id}</span>
                <div style={{ fontWeight:600, fontSize:14, marginTop:2 }}>{r.name}</div>
              </div>
              <span style={{ fontSize:11, fontWeight:600, padding:'3px 8px', borderRadius:6,
                background:'rgba(244,63,94,0.12)', color:'#f43f5e' }}>max +{r.max}</span>
            </div>
            <div style={{ fontSize:12, color:'var(--text2)', lineHeight:1.6 }}>{r.desc}</div>
            <div style={{ marginTop:8 }}>
              <code style={{ fontFamily:'var(--mono)', fontSize:11, color:'var(--text3)',
                background:'var(--surface2)', padding:'2px 8px', borderRadius:4, border:'1px solid var(--border)' }}>{r.reason}</code>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState('evaluate');
  const [history, setHistory] = useState([]);

  const addToHistory = txn => setHistory(h => [...h, txn]);
  const addBatch = txns => setHistory(h => [...h, ...txns]);

  const counts = {
    BLOCK: history.filter(t=>t.status==='BLOCK').length,
    HIGH_RISK: history.filter(t=>t.status==='HIGH_RISK').length,
    SUSPICIOUS: history.filter(t=>t.status==='SUSPICIOUS').length,
    SAFE: history.filter(t=>t.status==='SAFE').length,
  };

  const TABS = [
    { id:'evaluate', label:'🔍 Evaluate' },
    { id:'history',  label:`📋 History (${history.length})` },
    { id:'batch',    label:'⚡ Batch JSON' },
    { id:'rules',    label:'📏 Rules' },
  ];

  return (
    <div style={{ minHeight:'100vh', padding:'0 0 4rem' }}>
      <header style={{ borderBottom:'1px solid var(--border)', padding:'16px 32px',
        display:'flex', alignItems:'center', justifyContent:'space-between',
        background:'rgba(10,12,16,0.8)', backdropFilter:'blur(8px)',
        position:'sticky', top:0, zIndex:100 }}>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <span style={{ fontSize:22 }}>🛡️</span>
          <div>
            <div style={{ fontWeight:600, fontSize:16 }}>UPI Fraud Detector</div>
            <div style={{ fontSize:11, color:'var(--text3)' }}>10-rule real-time scoring engine</div>
          </div>
        </div>
        <div style={{ display:'flex', gap:16, fontSize:12 }}>
          {[['BLOCK','var(--block)'],['HIGH_RISK','var(--high)'],['SUSPICIOUS','var(--susp)'],['SAFE','var(--safe)']].map(([s,c]) => (
            <div key={s} style={{ textAlign:'center' }}>
              <div style={{ fontSize:18, fontWeight:600, color:c }}>{counts[s]}</div>
              <div style={{ color:'var(--text3)' }}>{s.replace('_',' ')}</div>
            </div>
          ))}
        </div>
      </header>

      <main style={{ maxWidth:960, margin:'0 auto', padding:'24px 24px' }}>
        <div style={{ display:'flex', gap:4, marginBottom:24, borderBottom:'1px solid var(--border)' }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              style={{ padding:'8px 16px', background:'none', border:'none', cursor:'pointer',
                color: tab===t.id ? 'var(--text)' : 'var(--text2)',
                borderBottom: tab===t.id ? '2px solid var(--accent)' : '2px solid transparent',
                fontWeight: tab===t.id ? 600 : 400, fontSize:13, marginBottom:-1 }}>
              {t.label}
            </button>
          ))}
        </div>

        {tab==='evaluate' && <EvaluateTab onResult={addToHistory} />}
        {tab==='history'  && <HistoryTab history={history} />}
        {tab==='batch'    && <BatchTab onResults={addBatch} />}
        {tab==='rules'    && <RulesTab />}
      </main>
    </div>
  );
}
