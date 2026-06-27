'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { getLoggedInUser, UserSession } from '@/lib/auth-client';
import {
  getLocalStudents, saveLocalStudents, saveLocalClasses,
  getLocalClasses, getLocalAttendance, queueAttendanceForSync, SyncQueueItem
} from '@/lib/indexeddb';
import { useSync } from '@/hooks/useSync';
import { Calendar, Check, X, Clock, UserCheck, FileText, Users, AlertCircle, RefreshCw, Download, Plus, UserPlus } from 'lucide-react';
import confetti from 'canvas-confetti';

/* ── tiny style helpers ───────────────────────────────────────── */
const card: React.CSSProperties = {
  background: 'var(--color-card)', border: '1px solid var(--color-border)',
  borderRadius: 20, padding: '20px 24px',
};
const statCard = (accent: string): React.CSSProperties => ({
  ...card, display: 'flex', flexDirection: 'column', alignItems: 'center',
  justifyContent: 'center', gap: 4, minWidth: 0,
});
const btn = (bg: string, fg = '#fff'): React.CSSProperties => ({
  display: 'inline-flex', alignItems: 'center', gap: 6,
  padding: '8px 16px', borderRadius: 10, border: 'none',
  background: bg, color: fg, fontWeight: 700, fontSize: 12, cursor: 'pointer',
  transition: 'opacity .15s',
});
const statusBtn = (active: boolean, bg: string, fg: string): React.CSSProperties => ({
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
  padding: '8px 14px', borderRadius: 10, fontSize: 12, fontWeight: 700,
  border: `1px solid ${active ? bg : 'var(--color-border)'}`,
  background: active ? `${bg}22` : 'transparent',
  color: active ? fg : 'var(--color-muted-fg)',
  cursor: 'pointer', transition: 'all .15s',
});

export default function TeacherDashboard() {
  const router = useRouter();
  const { isOnline } = useSync();
  const [user, setUser] = useState<UserSession | null>(null);
  const [classes, setClasses] = useState<any[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [students, setStudents] = useState<any[]>([]);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendance, setAttendance] = useState<Record<string, 'PRESENT' | 'ABSENT' | 'LATE'>>({});
  const [isSaved, setIsSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentRoll, setNewStudentRoll] = useState('');
  const [newStudentParentPhone, setNewStudentParentPhone] = useState('');
  const [addingStudent, setAddingStudent] = useState(false);

  useEffect(() => {
    const s = getLoggedInUser();
    if (!s || s.role !== 'TEACHER') { router.push('/login'); return; }
    setUser(s);
    if (s.roleDetails?.classes?.length) {
      setClasses(s.roleDetails.classes);
      setSelectedClass(s.roleDetails.classes[0].id);
    }
  }, [router]);

  useEffect(() => {
    if (!selectedClass || !user) return;
    (async () => {
      setLoading(true); setIsSaved(false); setMsg(null);
      try {
        let studentList: any[] = [];
        let marked: any[] = [];
        if (isOnline) {
          const sRes = await fetch(`/api/students?classId=${selectedClass}`);
          if (sRes.ok) { studentList = await sRes.json(); await saveLocalStudents(studentList.map(s => ({ id: s.id, name: s.name, rollNumber: s.rollNumber, classId: s.classId, parentId: s.parentId, parentPhone: s.parent?.phone || null, status: s.status }))); await saveLocalClasses(classes.map(c => ({ id: c.id, name: c.name, grade: c.grade, section: c.section }))); }
          const aRes = await fetch(`/api/attendance?classId=${selectedClass}&date=${date}`);
          if (aRes.ok) marked = await aRes.json();
        } else {
          studentList = await getLocalStudents(selectedClass);
          marked = await getLocalAttendance(selectedClass, date);
        }
        setStudents(studentList);
        const init: Record<string, 'PRESENT' | 'ABSENT' | 'LATE'> = {};
        studentList.forEach(s => { init[s.id] = 'PRESENT'; });
        marked.forEach((a: any) => { init[a.studentId] = a.status; });
        setAttendance(init);
        if (marked.length) setIsSaved(true);
      } finally { setLoading(false); }
    })();
  }, [selectedClass, date, isOnline, user, classes]);

  const mark = (id: string, status: 'PRESENT' | 'ABSENT' | 'LATE') => {
    setAttendance(p => ({ ...p, [id]: status })); setIsSaved(false);
  };

  const save = async () => {
    if (!user) return;
    setLoading(true); setMsg(null);
    const payload = Object.entries(attendance).map(([studentId, status]) => ({ studentId, status, date, markedById: user.id, classId: selectedClass }));
    try {
      if (isOnline) {
        const res = await fetch('/api/attendance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        if (!res.ok) throw new Error('Save failed');
        setMsg({ text: 'Attendance synchronised with cloud.', ok: true });
      } else {
        for (const r of payload) await queueAttendanceForSync({ id: `offline-${r.studentId}-${r.date}`, studentId: r.studentId, classId: r.classId, date: r.date, status: r.status, markedById: r.markedById, createdAt: new Date().toISOString() });
        setMsg({ text: 'Saved locally — will sync automatically when online.', ok: true });
      }
      setIsSaved(true);
      confetti({ particleCount: 60, spread: 50, origin: { y: .8 } });
    } catch {
      setMsg({ text: 'Error saving attendance. Please retry.', ok: false });
    } finally { setLoading(false); }
  };

  const exportCSV = () => {
    let csv = 'Roll,Name,Parent Phone,Status,Date\n';
    students.forEach(s => {
      csv += `"${s.rollNumber}","${s.name}","${s.parent?.phone || 'N/A'}","${attendance[s.id] || 'PRESENT'}","${date}"\n`;
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `Attendance_${selectedClass}_${date}.csv`;
    a.click();
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass || !newStudentName || !newStudentRoll) return;
    
    setAddingStudent(true);
    try {
      const res = await fetch('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newStudentName,
          rollNumber: newStudentRoll,
          classId: selectedClass,
          parentPhone: newStudentParentPhone || undefined
        })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to add student');
      
      setStudents(prev => [...prev, data]);
      setAttendance(prev => ({ ...prev, [data.id]: 'PRESENT' }));
      
      setMsg({ text: `Student ${newStudentName} added successfully.`, ok: true });
      setShowAddModal(false);
      setNewStudentName('');
      setNewStudentRoll('');
      setNewStudentParentPhone('');
    } catch (err: any) {
      setMsg({ text: err.message || 'Error adding student', ok: false });
    } finally {
      setAddingStudent(false);
    }
  };

  const present = Object.values(attendance).filter(s => s === 'PRESENT').length;
  const absent  = Object.values(attendance).filter(s => s === 'ABSENT').length;
  const late    = Object.values(attendance).filter(s => s === 'LATE').length;
  const pct     = students.length ? Math.round(((present + late * .5) / students.length) * 100) : 0;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-background)', color: 'var(--color-foreground)' }}>
      <Navbar />
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '28px 20px', display: 'flex', flexDirection: 'column', gap: 24 }}>

        {/* ── Controls ─────────────────────────────────────────────── */}
        <div style={{ ...card, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={22} style={{ color: 'var(--color-primary)' }} /> Mark Class Attendance
            </h1>
            <p style={{ color: 'var(--color-muted-fg)', fontSize: 13 }}>Select class and date below.</p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <select
              value={selectedClass}
              onChange={e => setSelectedClass(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: 10, border: '1px solid var(--color-border)', background: 'var(--color-input)', color: 'var(--color-foreground)', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
            >
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderRadius: 10, border: '1px solid var(--color-border)', background: 'var(--color-input)' }}>
              <Calendar size={15} style={{ color: 'var(--color-muted-fg)' }} />
              <input type="date" value={date} max={new Date().toISOString().split('T')[0]} onChange={e => setDate(e.target.value)}
                style={{ background: 'transparent', border: 'none', outline: 'none', fontWeight: 700, fontSize: 13, color: 'var(--color-foreground)', cursor: 'pointer' }} />
            </div>
          </div>
        </div>

        {/* ── Stats row ────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
          {[
            { label: 'Total', val: students.length, color: 'var(--color-primary)' },
            { label: 'Present', val: present, color: 'var(--color-success)' },
            { label: 'Absent',  val: absent,  color: 'var(--color-danger)' },
            { label: 'Rate',    val: `${pct}%`, color: 'var(--color-primary)' },
          ].map(s => (
            <div key={s.label} style={statCard(s.color)}>
              <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--color-muted-fg)' }}>{s.label}</span>
              <span style={{ fontSize: 26, fontWeight: 900, color: s.color }}>{s.val}</span>
            </div>
          ))}
        </div>

        {/* ── Message ──────────────────────────────────────────────── */}
        {msg && (
          <div className="animate-fade-in" style={{
            display: 'flex', gap: 10, alignItems: 'center',
            background: msg.ok ? 'var(--color-success-bg)' : 'var(--color-danger-bg)',
            color: msg.ok ? 'var(--color-success-fg)' : 'var(--color-danger-fg)',
            borderRadius: 14, padding: '12px 18px', fontSize: 13, fontWeight: 600,
          }}>
            {msg.ok ? <Check size={16} /> : <AlertCircle size={16} />}
            {msg.text}
          </div>
        )}

        {/* ── Roster ───────────────────────────────────────────────── */}
        <div style={{ ...card, padding: 0, overflow: 'hidden' }}>
          {/* toolbar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px', borderBottom: '1px solid var(--color-border)', background: 'var(--color-secondary)' }}>
            <span style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--color-muted-fg)' }}>Roster</span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button onClick={() => setShowAddModal(true)} style={btn('var(--color-secondary)', 'var(--color-primary)')}>
                <UserPlus size={13} /> Add Student
              </button>
              <button onClick={() => { const a: Record<string, 'PRESENT'> = {}; students.forEach(s => { a[s.id] = 'PRESENT'; }); setAttendance(a); setIsSaved(false); }} style={btn('var(--color-secondary)', 'var(--color-success)')}>
                <UserCheck size={13} /> All Present
              </button>
              <button onClick={exportCSV} disabled={!students.length} style={btn('var(--color-secondary)', 'var(--color-primary)')}>
                <Download size={13} /> Export CSV
              </button>
            </div>
          </div>

          {/* list */}
          {loading ? (
            <div style={{ padding: 60, textAlign: 'center', color: 'var(--color-muted-fg)' }}>
              <RefreshCw size={30} style={{ margin: '0 auto 12px', animation: 'spin 1s linear infinite', display: 'block' }} />
              Loading roster…
            </div>
          ) : students.length === 0 ? (
            <div style={{ padding: 60, textAlign: 'center', color: 'var(--color-muted-fg)' }}>
              <AlertCircle size={36} style={{ margin: '0 auto 10px', display: 'block', color: 'var(--color-warning)' }} />
              No students in this class.
            </div>
          ) : (
            students.map((s, i) => {
              const status = attendance[s.id] || 'PRESENT';
              return (
                <div key={s.id} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '14px 20px', gap: 16, flexWrap: 'wrap',
                  borderBottom: i < students.length - 1 ? '1px solid var(--color-border)' : 'none',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center',
                      justifyContent: 'center', fontWeight: 800, fontSize: 13,
                      background: 'rgba(59,130,246,.1)', color: 'var(--color-primary)',
                    }}>{s.rollNumber}</div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{s.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--color-muted-fg)' }}>
                        Parent: {s.parent?.phone || s.parentPhone || 'Not configured'}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => mark(s.id, 'PRESENT')} style={statusBtn(status === 'PRESENT', 'var(--color-success)', 'var(--color-success-fg)')}>
                      <Check size={13} /> Present
                    </button>
                    <button onClick={() => mark(s.id, 'LATE')} style={statusBtn(status === 'LATE', 'var(--color-warning)', 'var(--color-warning-fg)')}>
                      <Clock size={13} /> Late
                    </button>
                    <button onClick={() => mark(s.id, 'ABSENT')} style={statusBtn(status === 'ABSENT', 'var(--color-danger)', 'var(--color-danger-fg)')}>
                      <X size={13} /> Absent
                    </button>
                  </div>
                </div>
              );
            })
          )}

          {/* footer */}
          {students.length > 0 && (
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '14px 20px', borderTop: '1px solid var(--color-border)', flexWrap: 'wrap', gap: 12,
              background: 'var(--color-secondary)',
            }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: isSaved ? 'var(--color-success-fg)' : 'var(--color-muted-fg)', display: 'flex', alignItems: 'center', gap: 6 }}>
                {isSaved && <Check size={14} />}
                {isSaved ? 'Attendance saved for this date' : 'You have unsaved changes'}
              </span>
              <button
                onClick={save}
                disabled={loading || isSaved}
                style={{
                  ...btn(isSaved ? 'var(--color-success)' : 'var(--color-primary)'),
                  opacity: loading || isSaved ? .6 : 1, cursor: loading || isSaved ? 'not-allowed' : 'pointer',
                  padding: '10px 24px', fontSize: 13, borderRadius: 12,
                }}
              >
                <FileText size={15} />
                {loading ? 'Submitting…' : isSaved ? '✓ Saved' : 'Save Attendance'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Add Student Modal */}
      {showAddModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 20 }}>
          <div style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 20, width: '100%', maxWidth: 400, overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserPlus size={18} style={{ color: 'var(--color-primary)' }} />
                Add New Student
              </h2>
              <button onClick={() => setShowAddModal(false)} style={{ background: 'transparent', border: 'none', color: 'var(--color-muted-fg)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleAddStudent} style={{ padding: '24px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--color-muted-fg)', marginBottom: 6 }}>Full Name *</label>
                  <input required value={newStudentName} onChange={e => setNewStudentName(e.target.value)} type="text" placeholder="e.g. Rahul Sharma" style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid var(--color-border)', background: 'var(--color-input)', color: 'var(--color-foreground)', fontSize: 14 }} />
                </div>
                
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--color-muted-fg)', marginBottom: 6 }}>Roll Number *</label>
                  <input required value={newStudentRoll} onChange={e => setNewStudentRoll(e.target.value)} type="text" placeholder="e.g. 42" style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid var(--color-border)', background: 'var(--color-input)', color: 'var(--color-foreground)', fontSize: 14 }} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--color-muted-fg)', marginBottom: 6 }}>Parent Mobile (Optional)</label>
                  <input value={newStudentParentPhone} onChange={e => setNewStudentParentPhone(e.target.value)} type="tel" placeholder="e.g. +919876543210" style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid var(--color-border)', background: 'var(--color-input)', color: 'var(--color-foreground)', fontSize: 14 }} />
                  <p style={{ fontSize: 11, color: 'var(--color-muted-fg)', marginTop: 4 }}>Used to automatically link parent portal accounts.</p>
                </div>
              </div>
              
              <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                <button type="button" onClick={() => setShowAddModal(false)} style={{ padding: '10px 16px', borderRadius: 10, border: '1px solid var(--color-border)', background: 'transparent', color: 'var(--color-foreground)', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" disabled={addingStudent} style={{ padding: '10px 16px', borderRadius: 10, border: 'none', background: 'var(--color-primary)', color: '#fff', fontWeight: 600, fontSize: 13, cursor: addingStudent ? 'not-allowed' : 'pointer', opacity: addingStudent ? 0.7 : 1 }}>
                  {addingStudent ? 'Adding...' : 'Add Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
