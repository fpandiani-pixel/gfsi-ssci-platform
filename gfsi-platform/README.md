# GFSI × SSCI Unified Benchmarking Platform

> Full-stack Next.js + Supabase platform for managing the complete benchmarking lifecycle for GFSI and SSCI Certification Programme Owners (CPOs).

---

## Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router) + TypeScript |
| Styling | Tailwind CSS + DM Sans |
| Backend / DB | Supabase (PostgreSQL + RLS) |
| Auth | Supabase Auth |
| Storage | Supabase Storage |
| Deployment | Vercel |
| CI/CD | GitHub Actions |

---

## Features

### Role-based portals
- **CPO Portal** — Status overview, document submission, findings response, messaging
- **STM Dashboard** — Pipeline management, findings creation, CAPA review, dossier prep
- **HoO Executive View** — Cross-initiative analytics, deadline alerts, KPIs
- **SC Member View** — Dossier review and voting
- **Admin** — Full access + user/settings management

### Core modules
- ✅ Benchmark lifecycle tracking (Phases A→G + MCA)
- ✅ Findings & CAPA tracker with AI suggestion field
- ✅ Centralised messaging (no personal inbox)
- ✅ Document management with versioning
- ✅ BmRs Criteria Library (versioned)
- ✅ SC Dossier generation
- ✅ CPO Registry
- ✅ Analytics dashboard
- ✅ Role-based access control (RLS)
- ✅ CI/CD via GitHub Actions → Vercel

---

## Getting Started

### Prerequisites
- Node.js 18+
- A [Supabase](https://supabase.com) project
- A [Vercel](https://vercel.com) account

### 1. Clone & install

```bash
git clone https://github.com/YOUR_ORG/gfsi-ssci-platform.git
cd gfsi-ssci-platform
npm install
```

### 2. Configure environment

```bash
cp .env.local.example .env.local
```

Fill in your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 3. Set up Supabase database

1. Go to **Supabase Dashboard → SQL Editor**
2. Paste the contents of `supabase/schema.sql` and run it
3. Go to **Storage → New bucket** and create:
   - `documents` (private)
   - `avatars` (public)

### 4. Run locally

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

---

## Deployment

### Deploy to Vercel (recommended)

1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com) → New Project → Import your repo
3. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy

### Automatic deploys via GitHub Actions

Add these secrets in **GitHub → Settings → Secrets**:
- `VERCEL_TOKEN` — from Vercel Account Settings
- `VERCEL_ORG_ID` — from `.vercel/project.json` after first deploy
- `VERCEL_PROJECT_ID` — from `.vercel/project.json`

Every push to `main` → auto-deploys to production.  
Every PR → deploys a preview URL.

---

## User roles & access

| Role | Access |
|------|--------|
| `cpo` | Own benchmarks, documents, messages, findings response |
| `stm_gfsi` | All GFSI benchmarks, findings creation, CAPA review |
| `stm_ssci` | All SSCI benchmarks, findings creation, CAPA review |
| `hoo` | Full read access across both initiatives + analytics |
| `sc_member` | SC dossiers and voting only |
| `admin` | Full access including user management |

### Creating users

In Supabase Dashboard → Authentication → Users → Invite user.

To set a role, update the `profiles` table after user creation:

```sql
update profiles set role = 'stm_gfsi' where email = 'stm@cgf.org';
```

---

## Project structure

```
src/
├── app/
│   ├── login/              Login page
│   ├── auth/callback/      Supabase auth callback
│   └── dashboard/
│       ├── layout.tsx      Shell with sidebar + topbar
│       ├── page.tsx        Role-aware home (HoO/STM/CPO)
│       ├── pipeline/       Benchmark pipeline with filters
│       ├── benchmarks/     CPO benchmark list + [id] detail
│       ├── findings/       Findings & CAPA tracker
│       ├── documents/      Document upload & management
│       ├── messages/       Centralised messaging inbox
│       ├── criteria/       BmRs criteria library
│       ├── dossiers/       SC dossier management
│       ├── cpos/           CPO registry
│       └── analytics/      HoO analytics dashboard
├── components/
│   ├── layout/             Sidebar, TopBar
│   ├── dashboard/          HoODashboard, STMDashboard, CPODashboard
│   └── benchmarks/         BenchmarkDetail
└── lib/
    ├── supabase/           client.ts, server.ts
    └── types.ts            Full TypeScript types
supabase/
└── schema.sql              Complete DB schema with RLS + seed data
```

---

## Phase reference

| Phase | Name | Typical Duration |
|-------|------|-----------------|
| A | Application | 2–4 weeks |
| B | Desktop Review | 4–8 weeks |
| C | Office Visit | 1–2 weeks |
| D | CAPA | 4–8 weeks |
| E | Public Consultation | 4 weeks |
| F | CA Implementation | 4–8 weeks |
| G | SC Decision | 1–2 weeks |
| MCA | Monitoring of Continued Alignment | Annual |

---

## Next steps (Phase 2 roadmap)

- [ ] AI self-assessment gap detection (Claude API / RAG on BmRs)
- [ ] AI findings report drafting
- [ ] AI CAPA suggestion engine
- [ ] AI SC dossier auto-generation
- [ ] Salesforce integration (invoicing sync)
- [ ] E-signature integration (DocuSign / Adobe)
- [ ] Email-to-platform routing
- [ ] Multilingual support (EN/FR)

---

*Consumer Goods Forum — GFSI × SSCI — Confidential*
