'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { getLoggedInUser, UserSession } from '@/lib/auth-client';
import { LineChart, BarChart } from '@/components/ChartWrapper';
import { Users, School, Activity, Bell, BrainCircuit, Sparkles, UserPlus, Mail, TrendingUp, Calendar, Check, X, Clock } from 'lucide-react';

/* ── tiny style helpers ───────────────────────────────────────── */
const card: React.CSSProperties = {
  background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 20,
};
const sectionHeader: React.CSSProperties = {
  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
  padding: '12px 20px', borderBottom: '1px solid var(--color-border)',
  background: 'var(--color-secondary)',
};
const inp: React.CSSProperties = {
  padding: '8px 12px', borderRadius: 10, border: '1px solid var(--color-border)',
  background: 'var(--color-input)', color: 'var(--color-foreground)', fontSize: 12, outline: 'none',
};
const btn = (bg: string, fg = '#fff'): React.CSSProperties => ({
  display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px',
  borderRadius: 10, border: 'none', background: bg, color: fg,
  fontWeight: 700, fontSize: 12, cursor: 'pointer', transition: 'opacity .15s',
});

/* ── Risk badge ───────────────────────────────────────────────── */
function RiskBadge({ level }: { level: 'HIGH' | 'MEDIUM' | 'LOW' }) {
  const map = { HIGH: ['var(--color-danger-bg)', 'var(--color-danger-fg)'], MEDIUM: ['var(--color-warning-bg)', 'var(--color-warning-fg)'], LOW: ['var(--color-success-bg)', 'var(--color-success-fg)'] };
  const [bg, fg] = map[level];
  return <span style={{ background: bg, color: fg, borderRadius: 6, padding: '2px 8px', fontWeight: 800, fontSize: 10, textTransform: 'uppercase', letterSpacing: '.05em' }}>{level}</span>;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<UserSession | null>(null);
  const [stats, setStats] = useState({ students: 0, classes: 0 });
  const [students, setStudents] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [tab, setTab] = useState<'overview' | 'teachers' | 'students' | 'attendance'>('overview');

  /* Attendance Viewer */
  const [attClassId, setAttClassId] = useState('');
  const [attDate, setAttDate] = useState(new Date().toISOString().split('T')[0]);
  const [attRecords, setAttRecords] = useState<Record<string, string>>({});
  const [attLoading, setAttLoading] = useState(false);

  /* AI state */
  const [aiStudent, setAiStudent] = useState<any | null>(null);
  const [aiRisk, setAiRisk] = useState<any | null>(null);
  const [riskLoading, setRiskLoading] = useState(false);
  const [summaryClass, setSummaryClass] = useState('class-5a');
  const [aiSummary, setAiSummary] = useState<any | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  /* Teacher form */
  const [showTF, setShowTF] = useState(false);
  const [tName, setTName] = useState(''); const [tEmail, setTEmail] = useState('');
  const [tEmpId, setTEmpId] = useState(''); const [tPhone, setTPhone] = useState('');
  const [tClassIds, setTClassIds] = useState<string[]>([]);

  /* Student form */
  const [showSF, setShowSF] = useState(false);
  const [sName, setSName] = useState(''); const [sRoll, setSRoll] = useState('');
  const [sClassId, setSClassId] = useState(''); const [sPPhone, setSPPhone] = useState('');
  const [sPName, setSPName] = useState(''); const [sPEmail, setSPEmail] = useState('');

  useEffect(() => {
    const s = getLoggedInUser();
    if (!s || s.role !== 'ADMIN') { router.push('/login'); return; }
    setUser(s);
    load();
  }, [router]);

  const load = async () => {
    const [sr, tr, cr] = await Promise.all([fetch('/api/students'), fetch('/api/teachers'), fetch('/api/classes')]);
    const [sl, tl, cl] = await Promise.all([sr.ok ? sr.json() : [], tr.ok ? tr.json() : [], cr.ok ? cr.json() : []]);
    setStudents(sl); setTeachers(tl); setClasses(cl);
    setStats({ students: sl.length, classes: cl.length });
    if (cl.length > 0 && !attClassId) setAttClassId(cl[0].id);
  };

  const loadAttendance = async (cid: string, d: string) => {
    if (!cid) return;
    setAttLoading(true);
    try {
      const res = await fetch(`/api/attendance?classId=${cid}&date=${d}`);
      if (res.ok) {
        const records = await res.json();
        const map: Record<string, string> = {};
        records.forEach((r: any) => { map[r.studentId] = r.status; });
        setAttRecords(map);
      }
    } finally {
      setAttLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'attendance' && attClassId) {
      loadAttendance(attClassId, attDate);
    }
  }, [tab, attClassId, attDate]);

  const runRisk = async (s: any) => {
    setAiStudent(s); setRiskLoading(true); setAiRisk(null);
    const r = await fetch(`/api/ai/analyze?action=risk&studentId=${s.id}`);
    if (r.ok) setAiRisk(await r.json());
    setRiskLoading(false);
  };

  const runSummary = async () => {
    setSummaryLoading(true); setAiSummary(null);
    const r = await fetch(`/api/ai/analyze?action=summary&classId=${summaryClass}&date=${new Date().toISOString().split('T')[0]}`);
    if (r.ok) setAiSummary(await r.json());
    setSummaryLoading(false);
  };

  const addTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/teachers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: tName, email: tEmail, employeeId: tEmpId, phone: tPhone, classIds: tClassIds }) });
    setShowTF(false); setTName(''); setTEmail(''); setTEmpId(''); setTPhone(''); setTClassIds([]);
    load();
  };

  const addStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/students', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: sName, rollNumber: sRoll, classId: sClassId, parentName: sPName, parentPhone: sPPhone, parentEmail: sPEmail }) });
    setShowSF(false); setSName(''); setSRoll(''); setSClassId(''); setSPName(''); setSPPhone(''); setSPEmail('');
    load();
  };

  const delStudent = async (id: string) => {
    if (!confirm('Delete this student?')) return;
    await fetch(`/api/students?id=${id}`, { method: 'DELETE' });
    load();
  };

  /* chart data */
  const lineLabels = ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Wk 5', 'Wk 6'];
  const lineDS = [{ label: 'Attendance %', data: [92, 89, 78, 86, 91, 88], borderColor: '#3b82f6', backgroundColor: 'rgba(59,130,246,.06)', fill: true }];
  const barLabels = ['Grade 5', 'Grade 6', 'Grade 7'];
  const barDS = [
    { label: 'Target %', data: [95, 95, 95], backgroundColor: 'rgba(148,163,184,.15)' },
    { label: 'Current %', data: [89, 83, 91], backgroundColor: '#6366f1' },
  ];

  /* ── TAB UI ─────────────────────────────────────────────────── */
  const Tab = ({ id, label }: { id: typeof tab; label: string }) => (
    <button
      onClick={() => setTab(id)}
      style={{
        paddingBottom: 10, fontSize: 12, fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase',
        color: tab === id ? 'var(--color-primary)' : 'var(--color-muted-fg)',
        background: 'none', border: 'none',
        borderBottom: `2px solid ${tab === id ? 'var(--color-primary)' : 'transparent'}`,
        cursor: 'pointer', transition: 'color .15s',
      }}
    >{label}</button>
  );

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-background)', color: 'var(--color-foreground)' }}>
      <Navbar />
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '28px 20px', display: 'flex', flexDirection: 'column', gap: 24 }}>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 28, borderBottom: '1px solid var(--color-border)', flexWrap: 'wrap' }}>
          <Tab id="overview"  label="Overview & AI" />
          <Tab id="teachers"  label="Teachers" />
          <Tab id="students"  label="Students" />
          <Tab id="attendance" label="Class Attendance" />
        </div>

        {/* ══════════════ OVERVIEW ══════════════ */}
        {tab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

            {/* stat cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 16 }}>
              {[
                { icon: <Users size={22} />, color: '#3b82f6', label: 'Students', val: stats.students },
                { icon: <School size={22} />, color: '#6366f1', label: 'Classes',  val: stats.classes },
                { icon: <Activity size={22} />, color: '#10b981', label: 'Avg Attendance', val: '85%' },
                { icon: <Bell size={22} />, color: '#f59e0b', label: 'Alerts Sent', val: 4 },
              ].map(s => (
                <div key={s.label} style={{ ...card, padding: 20, display: 'flex', alignItems: 'center', gap: 16 }}>
                  <span style={{ padding: 12, borderRadius: 14, background: `${s.color}18`, color: s.color }}>{s.icon}</span>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-muted-fg)', textTransform: 'uppercase', letterSpacing: '.06em' }}>{s.label}</div>
                    <div style={{ fontSize: 26, fontWeight: 900 }}>{s.val}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* charts */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 20 }}>
              <div style={{ ...card, padding: 20 }}>
                <h3 style={{ fontWeight: 800, fontSize: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <TrendingUp size={16} style={{ color: 'var(--color-primary)' }} /> Weekly Attendance Trend
                </h3>
                <LineChart labels={lineLabels} datasets={lineDS} />
              </div>
              <div style={{ ...card, padding: 20 }}>
                <h3 style={{ fontWeight: 800, fontSize: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <School size={16} style={{ color: '#6366f1' }} /> Class Performance vs Target
                </h3>
                <BarChart labels={barLabels} datasets={barDS} />
              </div>
            </div>

            {/* AI Risk Predictor */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 20 }} className="md:grid-cols-[1fr_360px]">
              <div style={{ ...card, overflow: 'hidden' }}>
                <div style={{ ...sectionHeader }}>
                  <span style={{ fontWeight: 800, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Sparkles size={16} style={{ color: 'var(--color-primary)' }} /> Gemini AI Risk Predictor
                  </span>
                  <span style={{ background: 'var(--color-warning-bg)', color: 'var(--color-warning-fg)', fontSize: 10, fontWeight: 800, borderRadius: 6, padding: '2px 8px', textTransform: 'uppercase' }}>Dropout Alerts</span>
                </div>
                {students.length === 0 ? (
                  <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--color-muted-fg)', fontSize: 13 }}>
                    No students available for analysis.
                  </div>
                ) : (
                  students.slice(0, 5).map((s, i) => {
                    const pct = 70 + (i * 7) % 30; // Simulated attendance percentage
                    const risk: 'HIGH' | 'MEDIUM' | 'LOW' = pct < 75 ? 'HIGH' : pct < 85 ? 'MEDIUM' : 'LOW';
                    
                    return (
                      <div key={s.id} style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px',
                        borderBottom: i < Math.min(students.length, 5) - 1 ? '1px solid var(--color-border)' : 'none', gap: 16, flexWrap: 'wrap',
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{
                            width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 14,
                            background: risk === 'HIGH' ? 'var(--color-danger-bg)' : risk === 'MEDIUM' ? 'var(--color-warning-bg)' : 'var(--color-success-bg)',
                            color:      risk === 'HIGH' ? 'var(--color-danger-fg)' : risk === 'MEDIUM' ? 'var(--color-warning-fg)' : 'var(--color-success-fg)',
                          }}>{s.name.charAt(0)}</div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 14 }}>{s.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--color-muted-fg)' }}>{s.class?.name || 'Unassigned'} · Roll {s.rollNumber} · {s.parent?.user?.name || s.parent?.phone || 'N/A'}</div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                          <div style={{ textAlign: 'right' }}>
                            <RiskBadge level={risk} />
                            <div style={{ fontSize: 10, color: 'var(--color-muted-fg)', marginTop: 3 }}>{pct}% attendance</div>
                          </div>
                          <button onClick={() => runRisk(s)} style={btn('var(--color-primary)')}>Analyze</button>
                        </div>
                      </div>
                    );
                  })
                )}
                <div style={{ padding: '10px 20px', background: 'var(--color-secondary)', borderTop: '1px solid var(--color-border)', fontSize: 10, color: 'var(--color-muted-fg)', textAlign: 'center' }}>
                  Click "Analyze" to invoke Gemini for dropout predictions & interventions.
                </div>
              </div>

              {/* AI result panel */}
              <div style={{ ...card, padding: 20, minWidth: 280, display: 'flex', flexDirection: 'column', gap: 14, minHeight: 320 }}>
                {!aiStudent ? (
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: 'var(--color-muted-fg)', gap: 10 }}>
                    <BrainCircuit size={40} style={{ opacity: .4 }} />
                    <div style={{ fontWeight: 700 }}>AI Risk Profiler</div>
                    <div style={{ fontSize: 12 }}>Select a student to generate predictive analysis.</div>
                  </div>
                ) : riskLoading ? (
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, color: 'var(--color-muted-fg)' }}>
                    <Sparkles size={24} style={{ color: 'var(--color-primary)', animation: 'spin 1.5s linear infinite' }} />
                    <div style={{ fontSize: 12 }}>Querying gemini-1.5-flash…</div>
                  </div>
                ) : aiRisk ? (
                  <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div>
                      <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--color-muted-fg)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 4 }}>Student</div>
                      <div style={{ fontWeight: 800 }}>{aiStudent.name}</div>
                      <div style={{ fontSize: 10, color: 'var(--color-muted-fg)' }}>Powered by gemini-1.5-flash</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--color-muted-fg)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 4 }}>Risk Rating</div>
                      <RiskBadge level={aiRisk.riskLevel} />
                      <span style={{ fontSize: 11, color: 'var(--color-muted-fg)', marginLeft: 6 }}>({aiRisk.confidence}% confidence)</span>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--color-muted-fg)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 4 }}>Insight</div>
                      <p style={{ fontSize: 12, lineHeight: 1.7, background: 'var(--color-input)', borderRadius: 10, padding: '10px 12px' }}>{aiRisk.insight}</p>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--color-muted-fg)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 6 }}>Interventions</div>
                      <ul style={{ listStyle: 'disc', paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {aiRisk.interventions.map((it: string, i: number) => (
                          <li key={i} style={{ fontSize: 11, color: 'var(--color-muted-fg)', lineHeight: 1.6 }}>{it}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            {/* AI Report Summariser */}
            <div style={{ ...card, padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <div>
                  <h3 style={{ fontWeight: 800, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Sparkles size={16} style={{ color: 'var(--color-primary)' }} /> Gemini AI Report Summariser
                  </h3>
                  <p style={{ fontSize: 12, color: 'var(--color-muted-fg)', marginTop: 2 }}>Generate natural-language daily summaries for the headmaster.</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <select value={summaryClass} onChange={e => setSummaryClass(e.target.value)} style={{ ...inp }}>
                    {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <button onClick={runSummary} disabled={summaryLoading} style={btn('var(--color-primary)')}>
                    {summaryLoading ? 'Generating…' : 'Generate Summary'}
                  </button>
                </div>
              </div>

              {aiSummary && (
                <div className="animate-fade-in" style={{ background: 'var(--color-input)', borderRadius: 14, padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--color-primary)', marginBottom: 4 }}>Summary</div>
                    <p style={{ fontSize: 13, lineHeight: 1.8 }}>{aiSummary.summaryText}</p>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    <div>
                      <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--color-muted-fg)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 6 }}>Key Takeaways</div>
                      <ul style={{ listStyle: 'disc', paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {aiSummary.keyTakeaways.map((k: string, i: number) => <li key={i} style={{ fontSize: 12, color: 'var(--color-muted-fg)' }}>{k}</li>)}
                      </ul>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--color-muted-fg)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 6 }}>Suggestions</div>
                      <ul style={{ listStyle: 'disc', paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {aiSummary.suggestions.map((s: string, i: number) => <li key={i} style={{ fontSize: 12, color: 'var(--color-muted-fg)' }}>{s}</li>)}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ══════════════ TEACHERS ══════════════ */}
        {tab === 'teachers' && (
          <div style={{ ...card, overflow: 'hidden' }}>
            <div style={sectionHeader}>
              <span style={{ fontWeight: 800, fontSize: 14 }}>Teacher Registry</span>
              <button onClick={() => setShowTF(v => !v)} style={btn('var(--color-primary)')}>
                <UserPlus size={13} /> {showTF ? 'Cancel' : 'Add Teacher'}
              </button>
            </div>

            {showTF && (
              <form onSubmit={addTeacher} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, padding: 16, borderBottom: '1px solid var(--color-border)', background: 'var(--color-secondary)' }}>
                {[{ val: tName, set: setTName, ph: 'Full Name', type: 'text' }, { val: tEmail, set: setTEmail, ph: 'Email', type: 'email' }, { val: tEmpId, set: setTEmpId, ph: 'Employee ID', type: 'text' }, { val: tPhone, set: setTPhone, ph: 'Phone', type: 'tel' }].map(f => (
                  <input key={f.ph} type={f.type} required={f.ph !== 'Phone'} placeholder={f.ph} value={f.val} onChange={e => f.set(e.target.value)} style={{ ...inp, flex: '1 1 160px' }} />
                ))}
                <select multiple value={tClassIds} onChange={e => setTClassIds(Array.from(e.target.selectedOptions, o => o.value))} style={{ ...inp, flex: '1 1 120px', minHeight: 48 }}>
                  {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <button type="submit" style={{ ...btn('var(--color-success)'), flex: '1 1 120px' }}>Save</button>
              </form>
            )}

            {teachers.map((t, i) => (
              <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', borderBottom: i < teachers.length - 1 ? '1px solid var(--color-border)' : 'none', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(99,102,241,.12)', color: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
                    {t.user?.name?.charAt(0)}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{t.user?.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--color-muted-fg)', display: 'flex', gap: 8 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}><Mail size={11} />{t.user?.email}</span>
                      <span>· Emp: {t.employeeId}</span>
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {t.classes?.map((c: any) => (
                    <span key={c.id} style={{ fontSize: 10, fontWeight: 700, background: 'var(--color-secondary)', borderRadius: 6, padding: '3px 8px' }}>{c.name}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ══════════════ STUDENTS ══════════════ */}
        {tab === 'students' && (
          <div style={{ ...card, overflow: 'hidden' }}>
            <div style={sectionHeader}>
              <span style={{ fontWeight: 800, fontSize: 14 }}>Student Registry</span>
              <button onClick={() => setShowSF(v => !v)} style={btn('var(--color-primary)')}>
                <UserPlus size={13} /> {showSF ? 'Cancel' : 'Add Student'}
              </button>
            </div>

            {showSF && (
              <form onSubmit={addStudent} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, padding: 16, borderBottom: '1px solid var(--color-border)', background: 'var(--color-secondary)' }}>
                {[{ val: sName, set: setSName, ph: 'Student Name', type: 'text', req: true }, { val: sRoll, set: setSRoll, ph: 'Roll No.', type: 'text', req: true }, { val: sPName, set: setSPName, ph: 'Parent Name', type: 'text', req: false }, { val: sPPhone, set: setSPPhone, ph: 'Parent Phone', type: 'tel', req: false }, { val: sPEmail, set: setSPEmail, ph: 'Parent Email', type: 'email', req: false }].map(f => (
                  <input key={f.ph} type={f.type} required={f.req} placeholder={f.ph} value={f.val} onChange={e => f.set(e.target.value)} style={{ ...inp, flex: '1 1 150px' }} />
                ))}
                <select required value={sClassId} onChange={e => setSClassId(e.target.value)} style={{ ...inp, flex: '1 1 120px' }}>
                  <option value="">Select Class</option>
                  {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <button type="submit" style={{ ...btn('var(--color-success)'), flex: '1 1 120px' }}>Save Student</button>
              </form>
            )}

            {students.map((s, i) => (
              <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', borderBottom: i < students.length - 1 ? '1px solid var(--color-border)' : 'none', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(59,130,246,.1)', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 12 }}>{s.rollNumber}</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{s.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--color-muted-fg)' }}>{s.class?.name || 'Unassigned'} · Parent: {s.parent?.user?.name || 'N/A'}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 10, fontWeight: 800, background: 'var(--color-success-bg)', color: 'var(--color-success-fg)', borderRadius: 6, padding: '3px 8px', textTransform: 'uppercase' }}>{s.status}</span>
                  <button onClick={() => delStudent(s.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-danger)', fontWeight: 700, fontSize: 12, padding: '4px 8px', borderRadius: 6 }}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ══════════════ ATTENDANCE ══════════════ */}
        {tab === 'attendance' && (
          <div style={{ ...card, overflow: 'hidden' }}>
            <div style={sectionHeader}>
              <span style={{ fontWeight: 800, fontSize: 14 }}>View Class Attendance</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <select
                  value={attClassId}
                  onChange={e => setAttClassId(e.target.value)}
                  style={{ ...inp, cursor: 'pointer' }}
                >
                  {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 10, border: '1px solid var(--color-border)', background: 'var(--color-input)' }}>
                  <Calendar size={13} style={{ color: 'var(--color-muted-fg)' }} />
                  <input type="date" value={attDate} max={new Date().toISOString().split('T')[0]} onChange={e => setAttDate(e.target.value)}
                    style={{ background: 'transparent', border: 'none', outline: 'none', fontWeight: 700, fontSize: 12, color: 'var(--color-foreground)', cursor: 'pointer' }} />
                </div>
              </div>
            </div>

            <div style={{ padding: '0' }}>
              {attLoading ? (
                <div style={{ padding: 60, textAlign: 'center', color: 'var(--color-muted-fg)', fontSize: 13 }}>Loading attendance...</div>
              ) : (
                (() => {
                  const classStudents = students.filter(s => s.classId === attClassId);
                  
                  if (classStudents.length === 0) {
                    return <div style={{ padding: 60, textAlign: 'center', color: 'var(--color-muted-fg)', fontSize: 13 }}>No students in this class.</div>;
                  }

                  const allUnmarked = classStudents.every(s => !attRecords[s.id]);
                  if (allUnmarked) {
                     return <div style={{ padding: 60, textAlign: 'center', color: 'var(--color-muted-fg)', fontSize: 13 }}>Attendance has not been marked for this date yet.</div>;
                  }

                  return classStudents.map((s, i) => {
                    const status = attRecords[s.id] || 'NOT MARKED';
                    const sBg = status === 'PRESENT' ? 'var(--color-success-bg)' : status === 'ABSENT' ? 'var(--color-danger-bg)' : status === 'LATE' ? 'var(--color-warning-bg)' : 'var(--color-secondary)';
                    const sFg = status === 'PRESENT' ? 'var(--color-success-fg)' : status === 'ABSENT' ? 'var(--color-danger-fg)' : status === 'LATE' ? 'var(--color-warning-fg)' : 'var(--color-muted-fg)';
                    const sIcon = status === 'PRESENT' ? <Check size={14}/> : status === 'ABSENT' ? <X size={14}/> : status === 'LATE' ? <Clock size={14}/> : null;
                    
                    return (
                      <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', borderBottom: i < classStudents.length - 1 ? '1px solid var(--color-border)' : 'none', flexWrap: 'wrap', gap: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(59,130,246,.1)', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 12 }}>{s.rollNumber}</div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 14 }}>{s.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--color-muted-fg)' }}>Parent: {s.parent?.user?.name || s.parent?.phone || 'N/A'}</div>
                          </div>
                        </div>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: sBg, color: sFg, padding: '6px 12px', borderRadius: 8, fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>
                          {sIcon} {status}
                        </div>
                      </div>
                    );
                  });
                })()
              )}
            </div>
          </div>
        )}
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
