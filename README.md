# EduTrack - Automated Attendance System for Rural Schools

EduTrack is a production-quality, offline-first web application designed to digitize attendance monitoring in rural, low-resource school settings. With unstable internet infrastructure in mind, the application features an automatic local database synchronization engine, a Progressive Web App (PWA) configuration for offline installation, automated SMS/WhatsApp alerts to engage parents, and Google Gemini AI analytics to detect student dropout risks and generate customized administrative reports.

---

## 📖 Table of Contents
1. [Key Features](#-key-features)
2. [Tech Stack](#-tech-stack)
3. [Offline-First Architecture](#-offline-first-architecture)
4. [Google Gemini AI Integrations](#-google-gemini-ai-integrations)
5. [Database Schema & Supabase Setup](#-database-schema--supabase-setup)
6. [Local Installation Guide](#-local-installation-guide)
7. [Showcase Demo Credentials](#-showcase-demo-credentials)
8. [Folder Structure](#-folder-structure)

---

## 🌟 Key Features

### 1. Teacher Portal
*   **One-Click Marking**: Quick grid to mark students as Present, Absent, or Late.
*   **Bulk Actions**: Mark all students present instantly.
*   **Offline Mode**: Log attendance without GSM or Wi-Fi coverage.
*   **CSV Exports**: Download offline attendance logs directly in the browser.

### 2. Headmaster / Admin Dashboard
*   **Real-time Analytics**: High-impact charts showing weekly and monthly attendance percentages.
*   **AI Risk Predictor**: Dynamic student profiling flagging dropout risks below 75%.
*   **Registry Management**: Full CRUD operations to add/delete students and register teachers.
*   **AI Report Summaries**: Natural language summaries of class reports for print or storage.

### 3. Parent Portal
*   **Child Profiling**: Real-time attendance rate tracking and warnings if it falls below 75%.
*   **Visual Calendar**: Interactive grid highlighting past presences, lates, and absences.
*   **Alert logs**: History of simulated SMS/WhatsApp messages received.

---

## 🛠️ Tech Stack
*   **Frontend**: Next.js 14/15 (App Router), TypeScript, Tailwind CSS, Lucide Icons.
*   **Validation**: React Hook Form, Zod.
*   **Database**: Supabase PostgreSQL, Prisma ORM.
*   **Offline Cache**: IndexedDB (Native browser store), HTML5 Service Worker.
*   **AI Engine**: Google Gemini API (`@google/generative-ai` SDK).
*   **Visuals**: Chart.js (`react-chartjs-2`), Canvas Confetti.

---

## 📶 Offline-First Architecture

EduTrack handles network drops seamlessly using a dual database sync layer:

```mermaid
graph TD;
    UI[Teacher UI] --> DB_LAYER[Adaptive DB Layer];
    DB_LAYER -- Online --> SERVER[Next.js Backend APIs];
    DB_LAYER -- Offline --> INDEXED_DB[IndexedDB Cache];
    INDEXED_DB --> SYNC_QUEUE[Sync Outbox Queue];
    SYNC_QUEUE -- Connection Restored --> SERVER;
    SERVER --> POSTGRES[Supabase / Prisma PostgreSQL];
```

1.  **Service Worker (`public/sw.js`)**: Caches static assets, styles, scripts, and layouts. The interface loads instantly even with zero network.
2.  **Client-Side Cache (`src/lib/indexeddb.ts`)**: Stores the student lists and registers attendance records.
3.  **Sync Outbox Hook (`src/hooks/useSync.ts`)**: Listens to connectivity changes (`navigator.onLine`). When the browser goes online, it flushes the queue to the cloud database, giving celebratory micro-animations (confetti) on success.

---

## 🤖 Google Gemini AI Integrations

The system leverages `gemini-1.5-flash` for server-side cognitive features:
*   **AI Dropout Profiler**: Analyzes 30-day historical logs of absent/late states to classify student risk as `HIGH`, `MEDIUM`, or `LOW`. Detects agricultural, harvest, or monsoon-related anomalies.
*   **Suggested Interventions**: Returns actionable instructions (e.g. peer study programs, flexible study hours, parent-teacher reviews).
*   **Administrative Summaries**: Processes daily rosters to compile key takeaways and summaries for headmasters.

*Note: If no `GEMINI_API_KEY` is provided, the application runs in Demo Mode, supplying simulated analysis to guarantee standard sandboxed operations.*

---

## 💾 Database Schema & Supabase Setup

The database models are fully normalized in [schema.prisma](prisma/schema.prisma). To set up your Supabase database:

1.  Create a project in [Supabase](https://supabase.com/).
2.  Open the **SQL Editor** in the Supabase Dashboard.
3.  Copy and paste the contents of [supabase/schema.sql](supabase/schema.sql) and execute the query to create tables, constraints, and indexes.

---

## 🚀 Local Installation Guide

### 1. Prerequisite Checklist
*   Node.js v18 or later.
*   NPM v10 or later.

### 2. Configure Environment variables
Create a `.env` file in the project root:
```env
# Supabase Postgres URLs (Optional - Showcase falls back to dynamic local mock db if blank)
DATABASE_URL="postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres"

# Google Gemini API key (Optional - falls back to demo responses if blank)
GEMINI_API_KEY="AIzaSyYourGeminiApiKeyHere"
```

### 3. Install & Start Development Server
```bash
# Install dependencies
npm install --legacy-peer-deps

# Start in development mode
npm run dev
```

Open `http://localhost:3000` in your web browser.

---

## 🔑 Showcase Demo Credentials
To allow seamless testing of dashboards without creating databases, use these pre-loaded accounts in the login screen:

| Role | Username / Email | Password | Assigned Entity |
| :--- | :--- | :--- | :--- |
| **Headmaster / Admin** | `headmaster@school.org` | `admin123` | Devendra Singh (General Access) |
| **Teacher** | `anjali@school.org` | `teacher123` | Anjali Sharma (Assigned Grade 5-A) |
| **Parent** | `ramesh@parent.com` | `parent123` | Ramesh Kumar (Parent of Rahul Kumar) |

---

## 📂 Folder Structure
*   `prisma/` - Database models and Prisma Client client configuration.
*   `supabase/` - Production-ready raw SQL scripts.
*   `public/` - Web manifest and Service Worker caches.
*   `src/app/` - App router structure (frontends, auth, layouts, dynamic APIs).
*   `src/components/` - Custom global navbar, indicators, and ChartJS wrappers.
*   `src/hooks/` - Client-side synchronization hooks.
*   `src/lib/` - Unified database engine, mock data definitions, and Gemini clients.
