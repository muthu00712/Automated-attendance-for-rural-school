'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { setLoggedInUser, checkRoleRedirect, getLoggedInUser } from '@/lib/auth-client';
import { School, Mail, Lock, AlertCircle, ArrowRight, User, CheckCircle, Smartphone, Hash, Layers } from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';

/* ── shared style helpers ─────────────────────────────────────── */
const input: React.CSSProperties = {
  width: '100%',
  padding: '12px 12px 12px 42px',
  borderRadius: 12,
  border: '1px solid var(--color-border)',
  background: 'var(--color-input)',
  color: 'var(--color-foreground)',
  fontSize: 14,
  outline: 'none',
  transition: 'border-color .2s',
};

const label: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '.06em',
  textTransform: 'uppercase',
  color: 'var(--color-muted-fg)',
  marginBottom: 6,
  paddingLeft: 4,
};

/* ── Demo accounts ────────────────────────────────────────────── */
const DEMO = [
  { label: 'Headmaster', sub: 'Devendra Singh', color: '#6366f1', email: 'headmaster@school.org', pass: 'admin123' },
  { label: 'Teacher',    sub: 'Anjali Sharma',  color: '#3b82f6', email: 'anjali@school.org',     pass: 'teacher123' },
  { label: 'Parent',     sub: 'Ramesh Kumar',   color: '#10b981', email: 'ramesh@parent.com',      pass: 'parent123' },
];

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roleParam = searchParams.get('role');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Registration States
  const [isRegistering, setIsRegistering] = useState(false);
  const [regRole, setRegRole] = useState('PARENT');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regClassId, setRegClassId] = useState('');
  const [regRollNumber, setRegRollNumber] = useState('');
  const [regEmployeeId, setRegEmployeeId] = useState('');
  const [classes, setClasses] = useState<any[]>([]);

  useEffect(() => {
    const s = getLoggedInUser();
    if (s) router.push(checkRoleRedirect(s.role));
  }, [router]);

  useEffect(() => {
    if (roleParam === 'admin')   { setEmail('headmaster@school.org'); setPassword('admin123'); setIsRegistering(false); }
    if (roleParam === 'teacher') { setEmail('anjali@school.org');     setPassword('teacher123'); setIsRegistering(false); }
    if (roleParam === 'parent')  { setEmail('ramesh@parent.com');      setPassword('parent123'); setIsRegistering(false); }
  }, [roleParam]);

  // Fetch classes for registration dropdown
  useEffect(() => {
    if (isRegistering && classes.length === 0) {
      fetch('/api/classes')
        .then(res => res.json())
        .then(data => {
          setClasses(data);
          if (data.length > 0) setRegClassId(data[0].id);
        })
        .catch(err => console.error('Failed to load classes', err));
    }
  }, [isRegistering, classes.length]);

  const doLogin = async (e: string, p: string) => {
    setLoading(true); setError(null); setSuccessMessage(null);
    try {
      const res  = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e, password: p }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');
      setLoggedInUser(data.user);
      router.push(checkRoleRedirect(data.user.role));
    } catch (err: any) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (isRegistering) {
      setLoading(true); setError(null); setSuccessMessage(null);
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: regName,
            email: regEmail,
            phone: regPhone,
            password: regPassword,
            role: regRole,
            ...(regRole === 'PARENT' && { classId: regClassId, rollNumber: regRollNumber }),
            ...(regRole === 'TEACHER' && { classId: regClassId, employeeId: regEmployeeId }),
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Registration failed');
        setSuccessMessage('Registration successful! You can now sign in with your email.');
        setEmail(regEmail);
        setPassword(regPassword);
        setIsRegistering(false);
        setRegName('');
        setRegEmail('');
        setRegPhone('');
        setRegPassword('');
      } catch (err: any) {
        setError(err.message || 'Something went wrong during registration.');
      } finally {
        setLoading(false);
      }
    } else {
      doLogin(email, password);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--color-background)', color: 'var(--color-foreground)' }}>

      {/* ── Left panel (desktop only) ─────────────────────────────── */}
      <div style={{
        width: '42%', display: 'none',
        background: 'linear-gradient(145deg,#1e3a8a 0%,#1e1b4b 100%)',
        padding: '48px 40px', flexDirection: 'column', justifyContent: 'space-between', color: '#fff',
      }}
        className="md:flex"
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 20, color: '#93c5fd' }}>
          <span style={{ background: 'rgba(147,197,253,.15)', borderRadius: 10, padding: 6, display: 'flex' }}>
            <School size={22} style={{ color: '#93c5fd' }} />
          </span>
          EduTrack
        </div>

        <div>
          <h2 style={{ fontSize: 30, fontWeight: 900, lineHeight: 1.2, marginBottom: 16 }}>
            Digitising Rural Attendance,<br />Empowering Education.
          </h2>
          <p style={{ color: '#cbd5e1', fontSize: 14, lineHeight: 1.8 }}>
            EduTrack works 100% offline. Mark attendance with no internet — records sync automatically when connectivity returns.
          </p>
        </div>

        <div style={{ fontSize: 12, color: '#64748b' }}>© 2026 EduTrack System · v1.0.0</div>
      </div>

      {/* ── Right login panel ─────────────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '48px 32px', maxWidth: 520, margin: '0 auto', width: '100%', position: 'relative' }}>

        <div style={{ position: 'absolute', top: 16, right: 16 }}><ThemeToggle /></div>

        {/* Mobile brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 18, color: 'var(--color-primary)', marginBottom: 24 }} className="md:hidden">
          <School size={20} /> EduTrack
        </div>

        <h1 style={{ fontSize: 28, fontWeight: 900, marginBottom: 8 }}>
          {isRegistering ? 'Register Account' : 'Access Portal'}
        </h1>
        <p style={{ color: 'var(--color-muted-fg)', fontSize: 14, marginBottom: 32 }}>
          {isRegistering 
            ? 'Sign up for a new account to use EduTrack.' 
            : 'Sign in to your administrative dashboard or classroom.'}
        </p>

        {/* Success Alert */}
        {successMessage && (
          <div className="animate-fade-in" style={{
            display: 'flex', gap: 10, alignItems: 'center',
            background: 'var(--color-success-bg)', color: 'var(--color-success-fg)',
            borderRadius: 12, padding: '12px 16px', fontSize: 13, marginBottom: 20,
          }}>
            <CheckCircle size={18} style={{ flexShrink: 0 }} />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="animate-fade-in" style={{
            display: 'flex', gap: 10, alignItems: 'flex-start',
            background: 'var(--color-danger-bg)', color: 'var(--color-danger-fg)',
            borderRadius: 12, padding: '12px 16px', fontSize: 13, marginBottom: 20,
          }}>
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18, marginBottom: 28 }}>

          {isRegistering ? (
            <>
              <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
                {['PARENT', 'TEACHER', 'ADMIN'].map(r => (
                  <label key={r} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                    <input type="radio" name="role" value={r} checked={regRole === r} onChange={() => setRegRole(r)} />
                    {r.charAt(0) + r.slice(1).toLowerCase()}
                  </label>
                ))}
              </div>

              <div>
                <span style={label}>Your Full Name</span>
                <div style={{ position: 'relative' }}>
                  <User size={17} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-muted-fg)' }} />
                  <input type="text" required value={regName} onChange={e => setRegName(e.target.value)} placeholder="e.g. Ramesh Kumar" style={input} />
                </div>
              </div>

              <div>
                <span style={label}>Email Address</span>
                <div style={{ position: 'relative' }}>
                  <Mail size={17} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-muted-fg)' }} />
                  <input type="email" required value={regEmail} onChange={e => setRegEmail(e.target.value)} placeholder="name@domain.com" style={input} />
                </div>
              </div>

              <div>
                <span style={label}>Mobile Number {regRole === 'PARENT' && '(Matches Student parent phone)'}</span>
                <div style={{ position: 'relative' }}>
                  <Smartphone size={17} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-muted-fg)' }} />
                  <input type="tel" required value={regPhone} onChange={e => setRegPhone(e.target.value)} placeholder="e.g. +919876543210" style={input} />
                </div>
              </div>

              <div>
                <span style={label}>Password</span>
                <div style={{ position: 'relative' }}>
                  <Lock size={17} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-muted-fg)' }} />
                  <input type="password" required value={regPassword} onChange={e => setRegPassword(e.target.value)} placeholder="••••••••" style={input} />
                </div>
              </div>

              {(regRole === 'PARENT' || regRole === 'TEACHER') && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <span style={label}>{regRole === 'PARENT' ? 'Student Class' : 'Assigned Class'}</span>
                    <div style={{ position: 'relative' }}>
                      <Layers size={17} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-muted-fg)' }} />
                      <select 
                        required 
                        value={regClassId} 
                        onChange={e => setRegClassId(e.target.value)} 
                        style={{ ...input, paddingLeft: 42, height: 45, cursor: 'pointer', appearance: 'none' }}
                      >
                        {classes.map(c => (
                          <option key={c.id} value={c.id} style={{ background: 'var(--color-card)', color: 'var(--color-foreground)' }}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {regRole === 'PARENT' && (
                    <div>
                      <span style={label}>Student Roll No.</span>
                      <div style={{ position: 'relative' }}>
                        <Hash size={17} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-muted-fg)' }} />
                        <input type="text" required value={regRollNumber} onChange={e => setRegRollNumber(e.target.value)} placeholder="e.g. 01" style={input} />
                      </div>
                    </div>
                  )}

                  {regRole === 'TEACHER' && (
                    <div>
                      <span style={label}>Employee ID</span>
                      <div style={{ position: 'relative' }}>
                        <Hash size={17} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-muted-fg)' }} />
                        <input type="text" required value={regEmployeeId} onChange={e => setRegEmployeeId(e.target.value)} placeholder="e.g. EMP123" style={input} />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              <div>
                <span style={label}>Email Address</span>
                <div style={{ position: 'relative' }}>
                  <Mail size={17} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-muted-fg)' }} />
                  <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="teacher@school.org" style={input} />
                </div>
              </div>

              <div>
                <span style={label}>Password</span>
                <div style={{ position: 'relative' }}>
                  <Lock size={17} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-muted-fg)' }} />
                  <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" style={input} />
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              padding: '13px 24px', borderRadius: 12, border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
              background: loading ? '#93c5fd' : 'var(--color-primary)', color: '#fff',
              fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              transition: 'background .2s',
            }}
          >
            {loading 
              ? (isRegistering ? 'Registering…' : 'Authenticating…') 
              : (isRegistering ? 'Register Account' : 'Sign In')} 
            <ArrowRight size={16} />
          </button>
        </form>

        {/* Toggle between Sign In / Register */}
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <button
            type="button"
            onClick={() => {
              setIsRegistering(!isRegistering);
              setError(null);
              setSuccessMessage(null);
            }}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--color-primary)',
              fontWeight: 700,
              fontSize: 13,
              cursor: 'pointer',
              textDecoration: 'underline'
            }}
          >
            {isRegistering ? 'Already have an account? Sign In' : 'Need an account? Register here'}
          </button>
        </div>

        {/* Demo sandbox */}
        {!isRegistering && (
          <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 24 }}>
            <p style={{ textAlign: 'center', fontSize: 11, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--color-muted-fg)', marginBottom: 14 }}>
              Showcase — One-Click Sign In
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}>
              {DEMO.map(d => (
                <button
                  key={d.email}
                  onClick={() => doLogin(d.email, d.pass)}
                  disabled={loading}
                  style={{
                    border: '1px solid var(--color-border)', borderRadius: 12,
                    background: 'var(--color-card)', cursor: 'pointer',
                    padding: '10px 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                    transition: 'border-color .2s',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = d.color; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--color-border)'; }}
                >
                  <User size={18} style={{ color: d.color }} />
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-foreground)' }}>{d.label}</span>
                  <span style={{ fontSize: 10, color: 'var(--color-muted-fg)' }}>{d.sub}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-background)', color: 'var(--color-foreground)', fontWeight: 700 }}>Loading Portal…</div>}>
      <LoginContent />
    </Suspense>
  );
}
