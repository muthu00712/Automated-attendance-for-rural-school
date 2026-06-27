'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { School, WifiOff, MessageSquare, BrainCircuit, ChevronRight, CheckCircle } from 'lucide-react';

const FEATURES = [
  {
    icon: <WifiOff className="w-6 h-6" />,
    color: '#3b82f6',
    title: '100% Offline Capability',
    body: 'Teachers log attendance entirely offline. Data is stored locally via browser IndexedDB and syncs automatically when connectivity is restored.',
  },
  {
    icon: <BrainCircuit className="w-6 h-6" />,
    color: '#6366f1',
    title: 'AI Predictive Risk Engine',
    body: 'Gemini AI analyses 30-day attendance patterns, identifies students at risk of dropout, and suggests culturally suited teacher interventions.',
  },
  {
    icon: <MessageSquare className="w-6 h-6" />,
    color: '#10b981',
    title: 'Automated Parent Engagement',
    body: 'Simulated SMS / WhatsApp alerts fire automatically for every absent student, keeping parents in the loop and improving turnout.',
  },
  {
    icon: <CheckCircle className="w-6 h-6" />,
    color: '#3b82f6',
    title: 'Vercel & Supabase Ready',
    body: 'Normalised Prisma schema, Supabase Postgres support, and one-click Vercel deployment — production-grade from day one.',
  },
];

const PORTALS = [
  {
    role: 'admin',
    icon: <BrainCircuit className="w-6 h-6" />,
    accent: '#6366f1',
    title: 'Headmaster Dashboard',
    desc: 'Analytics, AI risk scores, registry management, CSV / PDF exports.',
  },
  {
    role: 'teacher',
    icon: <School className="w-6 h-6" />,
    accent: '#3b82f6',
    title: 'Teacher Portal',
    desc: 'One-click daily attendance, offline mode, date history, CSV download.',
  },
  {
    role: 'parent',
    icon: <MessageSquare className="w-6 h-6" />,
    accent: '#10b981',
    title: 'Parent Portal',
    desc: 'Child attendance rate, presence calendar, SMS notification log.',
  },
];

export default function Home() {
  const router = useRouter();

  return (
    <div style={{ minHeight: '100vh', background: '#020617', color: '#f8fafc', display: 'flex', flexDirection: 'column' }}>

      {/* ── Header ─────────────────────────────────────────────────── */}
      <header style={{
        position: 'sticky', top: 0, zIndex: 40,
        background: 'rgba(2,6,23,.85)', backdropFilter: 'blur(12px)',
        borderBottom: '1px solid #1e293b',
        padding: '12px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 20, color: '#60a5fa' }}>
          <span style={{ background: 'rgba(96,165,250,.12)', borderRadius: 10, padding: 6, display: 'flex' }}>
            <School size={22} style={{ color: '#60a5fa' }} />
          </span>
          EduTrack
        </div>
        <Link
          href="/login"
          style={{
            background: '#2563eb', color: '#fff', borderRadius: 12, padding: '8px 20px',
            fontWeight: 700, fontSize: 14, textDecoration: 'none',
          }}
        >
          Access Portal →
        </Link>
      </header>

      {/* ── Hero ───────────────────────────────────────────────────── */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '80px 24px 48px', textAlign: 'center', maxWidth: 960, margin: '0 auto', width: '100%' }}>

        <div className="animate-pulse-slow" style={{
          display: 'inline-flex', alignItems: 'center', gap: 8,
          background: 'rgba(96,165,250,.1)', color: '#60a5fa',
          borderRadius: 100, padding: '6px 16px', fontSize: 12, fontWeight: 700, marginBottom: 28,
        }}>
          <BrainCircuit size={14} />
          Powered by Gemini AI · Offline-First PWA
        </div>

        <h1 style={{
          fontSize: 'clamp(32px,6vw,60px)', fontWeight: 900, lineHeight: 1.12,
          background: 'linear-gradient(135deg,#fff 0%,#93c5fd 60%,#818cf8 100%)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          marginBottom: 24,
        }}>
          Automated Attendance<br />for Rural Schools
        </h1>

        <p style={{ color: '#94a3b8', fontSize: 16, lineHeight: 1.7, maxWidth: 640, marginBottom: 56 }}>
          Bridge the digital divide with an offline-first tracker. Mark attendance in seconds, notify parents instantly via SMS, and predict dropout risks — even on intermittent rural internet.
        </p>

        {/* ── Portal cards ─────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 20, width: '100%', marginBottom: 80 }}>
          {PORTALS.map(p => (
            <button
              key={p.role}
              onClick={() => router.push(`/login?role=${p.role}`)}
              style={{
                background: 'rgba(15,23,42,.7)', border: '1px solid #1e293b',
                borderRadius: 20, padding: 28, textAlign: 'left', cursor: 'pointer',
                transition: 'border-color .2s, background .2s', display: 'flex', flexDirection: 'column', gap: 12,
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = p.accent; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#1e293b'; }}
            >
              <span style={{ background: `${p.accent}18`, color: p.accent, borderRadius: 12, padding: 10, display: 'inline-flex', width: 'fit-content' }}>
                {p.icon}
              </span>
              <div>
                <div style={{ fontWeight: 800, fontSize: 16, color: '#f1f5f9', marginBottom: 6 }}>{p.title}</div>
                <div style={{ fontSize: 13, color: '#64748b', lineHeight: 1.6 }}>{p.desc}</div>
              </div>
            </button>
          ))}
        </div>

        {/* ── Features ─────────────────────────────────────────────── */}
        <div style={{ borderTop: '1px solid #1e293b', paddingTop: 64, width: '100%' }}>
          <h2 style={{ fontSize: 28, fontWeight: 800, marginBottom: 40, color: '#e2e8f0' }}>
            Engineered for Rural Constraints
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 32, textAlign: 'left' }}>
            {FEATURES.map(f => (
              <div key={f.title} style={{ display: 'flex', gap: 16 }}>
                <span style={{ color: f.color, flexShrink: 0, marginTop: 2 }}>{f.icon}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15, color: '#e2e8f0', marginBottom: 6 }}>{f.title}</div>
                  <div style={{ fontSize: 13, color: '#64748b', lineHeight: 1.7 }}>{f.body}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      <footer style={{ borderTop: '1px solid #1e293b', padding: '24px 0', textAlign: 'center', fontSize: 12, color: '#475569' }}>
        © 2026 EduTrack — Digitising rural education, one school at a time.
      </footer>
    </div>
  );
}
