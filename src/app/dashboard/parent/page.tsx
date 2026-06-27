'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { getLoggedInUser, UserSession } from '@/lib/auth-client';
import { getLocalAttendanceForStudent, getLocalStudents } from '@/lib/indexeddb';
import { useSync } from '@/hooks/useSync';
import { Calendar, MessageSquare, CheckCircle, XCircle, Clock, AlertTriangle, BookOpen } from 'lucide-react';

/* ── Stat tile ────────────────────────────────────────────────── */
function StatTile({ icon, label, val, accent }: { icon: React.ReactNode; label: string; val: string | number; accent: string }) {
  return (
    <div style={{
      background: 'var(--color-card)', border: '1px solid var(--color-border)',
      borderRadius: 18, padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 14,
    }}>
      <span style={{ padding: 12, borderRadius: 12, background: `${accent}18`, color: accent }}>{icon}</span>
      <div>
        <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--color-muted-fg)' }}>{label}</div>
        <div style={{ fontSize: 24, fontWeight: 900, color: accent }}>{val}</div>
      </div>
    </div>
  );
}

/* ── Calendar day pill ────────────────────────────────────────── */
function DayPill({ date, status }: { date: string; status: string }) {
  const map: Record<string, [string, string]> = {
    PRESENT: ['var(--color-success-bg)', 'var(--color-success-fg)'],
    LATE:    ['var(--color-warning-bg)', 'var(--color-warning-fg)'],
    ABSENT:  ['var(--color-danger-bg)',  'var(--color-danger-fg)'],
  };
  const [bg, fg] = map[status] || map.PRESENT;
  return (
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      background: bg, color: fg, borderRadius: 10, padding: '8px 12px', fontSize: 11, fontWeight: 700,
    }}>
      <span>{date}</span>
      <span style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: '.05em' }}>{status}</span>
    </div>
  );
}

export default function ParentDashboard() {
  const router = useRouter();
  const { isOnline } = useSync();
  const [user, setUser] = useState<UserSession | null>(null);
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [child, setChild] = useState<any>(null);
  const [records, setRecords] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const s = getLoggedInUser();
    if (!s || s.role !== 'PARENT') { router.push('/login'); return; }
    setUser(s);

    const studentsList = s.roleDetails?.students || [];
    let initialChildId = null;
    if (studentsList.length > 0) {
      initialChildId = studentsList[0].id;
    } else if (s.roleDetails?.studentId) {
      initialChildId = s.roleDetails.studentId;
    }

    setSelectedChildId(initialChildId);
    if (initialChildId) {
      loadData(initialChildId);
    } else {
      setLoading(false);
    }
  }, [router]);

  const loadData = async (childId: string) => {
    setLoading(true);
    try {
      let student = null, attList: any[] = [], notifList: any[] = [];

      if (isOnline) {
        const sr = await fetch('/api/students');
        if (sr.ok) {
          const all = await sr.json();
          student = all.find((x: any) => x.id === childId);
        }
        const nr = await fetch(`/api/notifications?studentId=${childId}`);
        if (nr.ok) notifList = await nr.json();
        
        const ar = await fetch(`/api/attendance?studentId=${childId}`);
        if (ar.ok) attList = await ar.json();
      } else {
        const cached = await getLocalStudents();
        student = cached.find(x => x.id === childId);
        attList = await getLocalAttendanceForStudent(childId);
      }

      setChild(student);
      setRecords(attList.sort((a, b) => b.date.localeCompare(a.date)));
      setNotifications(notifList);
    } finally { setLoading(false); }
  };

  const studentsList = user?.roleDetails?.students || [];

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-background)', color: 'var(--color-foreground)', fontWeight: 700 }}>
      Loading Parent Portal…
    </div>
  );

  if (studentsList.length === 0 && !child) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--color-background)', color: 'var(--color-foreground)' }}>
        <Navbar />
        <div style={{ maxWidth: 600, margin: '80px auto 0', padding: '0 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 20, alignItems: 'center' }}>
          <div style={{ padding: 24, borderRadius: '50%', background: 'var(--color-danger-bg)', color: 'var(--color-danger-fg)' }}>
            <AlertTriangle size={48} />
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 900 }}>No Linked Students</h1>
          <p style={{ color: 'var(--color-muted-fg)', fontSize: 14, lineHeight: 1.6 }}>
            Your parent portal account is registered with mobile number <strong style={{ color: 'var(--color-foreground)' }}>{user?.roleDetails?.phone || 'N/A'}</strong>, but we couldn't find any students matching this number in the system.
          </p>
          <div style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 16, padding: 18, width: '100%', fontSize: 12, textAlign: 'left', lineHeight: 1.6 }}>
            <p style={{ fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--color-muted-fg)' }}>Next Steps:</p>
            <ol style={{ paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <li>Contact the school administrator or class teacher.</li>
              <li>Provide them with your registered mobile number: <strong>{user?.roleDetails?.phone || 'N/A'}</strong>.</li>
              <li>Once they update the student profile with your phone number, sign out and sign back in to view your child's attendance.</li>
            </ol>
          </div>
          <button 
            onClick={() => {
              const { clearLoggedInUser } = require('@/lib/auth-client');
              clearLoggedInUser();
              router.push('/login');
            }}
            style={{ padding: '12px 24px', borderRadius: 12, background: 'var(--color-primary)', color: '#fff', border: 'none', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}
          >
            Sign Out & Return
          </button>
        </div>
      </div>
    );
  }

  const total   = records.length;
  const present = records.filter(r => r.status === 'PRESENT').length;
  const absent  = records.filter(r => r.status === 'ABSENT').length;
  const late    = records.filter(r => r.status === 'LATE').length;
  const rate    = total > 0 ? Math.round(((present + late * .5) / total) * 100) : 95;
  const low     = rate < 75;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-background)', color: 'var(--color-foreground)' }}>
      <Navbar />
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '28px 20px', display: 'flex', flexDirection: 'column', gap: 24 }}>

        {/* ── Sibling Child Selector Dropdown ─────────────────────── */}
        {studentsList.length > 1 && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 10, marginBottom: -8 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-muted-fg)', textTransform: 'uppercase', letterSpacing: '.05em' }}>Select Child:</span>
            <select
              value={selectedChildId || ''}
              onChange={e => {
                const cid = e.target.value;
                setSelectedChildId(cid);
                loadData(cid);
              }}
              style={{
                padding: '8px 16px',
                borderRadius: 10,
                background: 'var(--color-card)',
                color: 'var(--color-foreground)',
                border: '1px solid var(--color-border)',
                fontWeight: 600,
                fontSize: 13,
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              {studentsList.map((s: any) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.class?.name || 'Unassigned'})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* ── Hero banner ─────────────────────────────────────────── */}
        <div style={{
          background: 'linear-gradient(135deg,#1d4ed8 0%,#4f46e5 100%)',
          borderRadius: 24, padding: '28px 32px', color: '#fff',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16,
        }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', opacity: .75, marginBottom: 6 }}>Student Profile</div>
            <h1 style={{ fontSize: 28, fontWeight: 900, marginBottom: 6 }}>{child?.name || 'Rahul Kumar'}</h1>
            <p style={{ fontSize: 13, opacity: .9, display: 'flex', alignItems: 'center', gap: 8 }}>
              <BookOpen size={14} />
              Roll No: {child?.rollNumber || '01'} · {child?.class?.name || 'Grade 5-A'}
            </p>
          </div>
          <div style={{ background: 'rgba(255,255,255,.12)', backdropFilter: 'blur(8px)', borderRadius: 18, padding: '16px 24px', textAlign: 'center' }}>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em', opacity: .8, marginBottom: 4 }}>Attendance Rate</div>
            <div style={{ fontSize: 42, fontWeight: 900, lineHeight: 1 }}>{rate}%</div>
          </div>
        </div>

        {/* ── Stats row ────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 14 }}>
          <StatTile icon={<Calendar size={20} />}     label="Days Logged" val={total}   accent="#3b82f6" />
          <StatTile icon={<CheckCircle size={20} />}  label="Present"     val={present}  accent="var(--color-success)" />
          <StatTile icon={<XCircle size={20} />}      label="Absent"      val={absent}   accent="var(--color-danger)" />
          <StatTile icon={<Clock size={20} />}         label="Late"        val={late}     accent="var(--color-warning)" />
        </div>

        {/* ── Low-attendance warning ───────────────────────────────── */}
        {low && (
          <div className="animate-fade-in" style={{
            display: 'flex', gap: 12, alignItems: 'flex-start',
            background: 'var(--color-danger-bg)', color: 'var(--color-danger-fg)',
            borderRadius: 16, padding: '14px 18px', fontSize: 13,
          }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              <div style={{ fontWeight: 800, marginBottom: 2 }}>Attention: Low Attendance Rate</div>
              <div style={{ fontSize: 12, lineHeight: 1.7, opacity: .85 }}>
                Attendance is below the mandated 75%. Please contact the class teacher as soon as possible.
              </div>
            </div>
          </div>
        )}

        {/* ── Calendar + Notifications ─────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 20 }}>

          {/* Calendar grid */}
          <div style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 20, padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h3 style={{ fontWeight: 800, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Calendar size={16} style={{ color: 'var(--color-primary)' }} /> Attendance Log Calendar
            </h3>
            {records.length === 0 ? (
              <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--color-muted-fg)', fontSize: 12 }}>No records found.</div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 8 }}>
                {records.slice(0, 15).map(r => <DayPill key={r.id} date={r.date} status={r.status} />)}
              </div>
            )}
            {/* Legend */}
            <div style={{ display: 'flex', gap: 16, justifyContent: 'center', paddingTop: 8, borderTop: '1px solid var(--color-border)', fontSize: 10, fontWeight: 700, color: 'var(--color-muted-fg)', textTransform: 'uppercase', letterSpacing: '.05em' }}>
              {[['var(--color-success)', 'Present'], ['var(--color-warning)', 'Late'], ['var(--color-danger)', 'Absent']].map(([c, l]) => (
                <span key={l} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: c as string, display: 'inline-block' }} />{l}
                </span>
              ))}
            </div>
          </div>

          {/* Notifications */}
          <div style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 20, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 style={{ fontWeight: 800, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <MessageSquare size={16} style={{ color: '#10b981' }} /> SMS & WhatsApp Alerts
            </h3>
            {notifications.length === 0 ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: 'var(--color-muted-fg)', padding: '40px 0', gap: 10 }}>
                <CheckCircle size={32} style={{ opacity: .4, color: 'var(--color-success)' }} />
                <div style={{ fontSize: 12 }}>No absence notifications — great attendance!</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {notifications.map(n => (
                  <div key={n.id} className="animate-fade-in" style={{
                    background: 'var(--color-input)', borderRadius: 12, padding: '12px 14px',
                    display: 'flex', flexDirection: 'column', gap: 6,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, fontWeight: 700, color: 'var(--color-muted-fg)' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <MessageSquare size={11} style={{ color: '#10b981' }} /> SMS Dispatch
                      </span>
                      <span>{new Date(n.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p style={{ fontSize: 12, lineHeight: 1.7, color: 'var(--color-foreground)' }}>{n.message}</p>
                  </div>
                ))}
              </div>
            )}
            <div style={{ paddingTop: 8, borderTop: '1px solid var(--color-border)', fontSize: 10, color: 'var(--color-muted-fg)', textAlign: 'center', lineHeight: 1.6 }}>
              Alerts are sent automatically to {user?.roleDetails?.phone || 'the registered number'} whenever the student is marked Absent.
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
