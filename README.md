# Apex Hospitals — CEO Intelligence Dashboard

An AI-powered hospital operating system built for CEOs of large Indian multi-specialty hospital chains. Designed to answer strategic questions within seconds — not to display charts for the sake of charts, but to surface root causes, flag risks, and recommend actions.

The live demo is pre-loaded with 90 days of procedurally generated data for **Apex Multispecialty Hospitals, Hyderabad** — a 450-bed chain modelled after Apollo/Fortis/Narayana-scale operations.

---

## What It Does

The dashboard is organized into 11 focused modules, each answering a distinct set of CEO-level questions.

| Module | Route | Core Questions Answered |
|---|---|---|
| **Command Center** | `/` | Is the hospital healthy right now? What needs immediate attention? |
| **Revenue Intelligence** | `/revenue` | Where is money coming from? Where are we leaking it? Which departments are driving growth? |
| **Insurance & Claims** | `/insurance` | How much cash is trapped in claims? Which payers are rejecting and why? |
| **Bed Management** | `/beds` | Which wards are at capacity? Who is blocking beds? What will occupancy look like in 7 days? |
| **Patient Flow & LOS** | `/patient-flow` | Who is staying longer than they should? What is the cost of delayed discharges? |
| **Emergency (ER/ED)** | `/emergency` | Is the ER overwhelmed? What is driving wait times? Is a surge coming? |
| **Operational Efficiency** | `/operations` | Are OTs running efficiently? Is lab turnaround causing delays? |
| **Asset Utilization** | `/assets` | Which machines are idle? What revenue are we losing from unused capacity? |
| **Patient Safety** | `/safety` | Where are safety events happening? Is the HAI rate trending up? |
| **Predictive Analytics** | `/predictive` | What will revenue, occupancy, and rejections look like over the next 30 days? |
| **Advanced BI** | `/advanced-bi` | Which departments should we invest in? Where are our strategic opportunities? |

Every module feeds from a single data engine — all numbers are consistent and cross-referential. The AI Concierge (slide-over panel) has access to all live metrics and can answer free-form strategic questions.

---

## Key Features

### Executive Command Center
The default landing page. Displays:
- **Hospital Health Score** — animated ring gauge (0–100), composite of financial, occupancy, safety, and quality metrics
- **8 live KPI cards** with 30-day sparklines: Revenue MTD, Bed Occupancy, ICU Occupancy, ER Wait Time, Patient Satisfaction, Claim Approval Rate, Avg Revenue/Patient, Revenue Blocked in Claims
- **Revenue vs Target** — 30-day trend line with dashed target reference
- **Revenue by Department** — horizontal bar chart ranked by contribution
- **Ward Occupancy** — colour-coded progress bars per ward (green/amber/red)
- **Active Alerts** — severity-ranked AI-generated alerts with root cause, business impact, and recommended action
- **Operational gauges** — OT Utilization, Staff Attendance, Cash Collection Efficiency, Readmission Rate

### AI Concierge
A slide-over panel (accessible from the header) backed by a real LLM. Not mock responses.

- **Model**: `llama-3.3-70b-versatile` via Groq API (sub-second responses via LPU hardware)
- **Context**: On every message, the current store state is serialised into a structured system prompt — today's KPIs, active alerts, top departments by revenue, slowest-settling payers, and the baked-in crisis event history
- **Streaming**: Token-by-token display. The border pulses while the AI is processing.
- **Suggested questions**: Clickable chips derived from active alerts (e.g. "Why is ICU occupancy critical?")
- **Conversation history**: Session-scoped, with a clear button
- **Temperature**: 0.3 — precise and data-driven, not generative

To use the concierge, set `VITE_GROQ_API_KEY` in your `.env` file (see Setup).

### AI-Generated Alerts
Five pre-seeded alerts demonstrate the alert engine's format:
1. ICU Occupancy at 94% — critical, with bed transfer recommendation
2. New India Assurance rejection rate spike — coding mismatch root cause identified, INR at risk quantified
3. PET-CT Scanner underutilised — opportunity cost calculated per idle slot
4. Cardiology revenue +12% WoW — positive alert with expansion recommendation
5. ER Wait Time >45 min — emergency severity, surge protocol recommended

Each alert contains: severity level, root cause (`why`), quantified business impact in INR, and a specific recommended action.

### Baked-in Crisis Event
A dengue surge event is embedded into the data 18–24 days ago — ER volume spiked 60%, elective admissions were delayed, and revenue dropped ~18% over 6 days. The data recovers progressively to baseline. The AI Concierge references this when asked "Why did revenue decline?" or "What caused the ER surge?"

---

## Tech Stack

| Layer | Technology | Reason |
|---|---|---|
| Framework | React 18 + TypeScript 5 | Component model at 11-module scope; TypeScript enforces data shape consistency across the entire pipeline |
| Build | Vite | < 300ms cold start; native ESM; fast HMR |
| Charts | Apache ECharts (`echarts-for-react`) | Natively supports heatmaps, treemaps, gauge charts, confidence-band forecast lines, and sparklines; canvas-based — no SVG jank at scale |
| UI Components | Tailwind CSS + shadcn/ui | Full aesthetic control (own the code); Radix UI accessibility primitives; dark theme via CSS variables |
| State | Zustand (4 domain slices) | Simpler than Redux; works outside React components (critical for data engine push); no re-render cascades |
| Routing | React Router v6 (SPA) | Lazy-loaded routes; shared state persists across navigation |
| AI | Groq API (`groq-sdk`) + streaming | OpenAI-compatible; LPU hardware delivers < 1s full responses; streaming used for perceived responsiveness |
| Data | Procedural `dataEngine.ts` + `@faker-js/faker` | Static JSON breaks the moment you need trend lines. Seeded generation gives reproducible 90-day rolling data. |
| Date handling | `date-fns` | Lightweight, tree-shakeable |

---

## Architecture

```
src/
├── data/
│   ├── schema.ts              ← Single source of truth — all TypeScript types
│   └── dataEngine.ts          ← Procedural 90-day data generation from schema types
│
├── store/
│   ├── dashboardStore.ts      ← Health score, alerts, active module, sidebar state
│   ├── financialStore.ts      ← Revenue records, department summaries, payer summaries, claims
│   ├── patientStore.ts        ← Bed records, LOS data, patient flow, ER records
│   └── aiStore.ts             ← Concierge message history, streaming state, suggested questions
│
├── modules/                   ← One folder per dashboard page (lazy-loaded routes)
│   ├── CommandCenter/
│   ├── RevenueIntelligence/
│   ├── BedManagement/
│   ├── InsuranceClaims/
│   ├── ERIntelligence/
│   ├── PatientFlow/
│   ├── AssetUtilization/
│   ├── PatientSafety/
│   ├── OperationalEfficiency/
│   ├── PredictiveAnalytics/
│   └── AdvancedBI/
│
├── components/
│   ├── layout/                ← AppLayout, Sidebar (collapsible), Header, live clock
│   ├── charts/                ← BaseChart (ECharts wrapper), GaugeRing, Sparkline
│   ├── cards/                 ← KPICard (with sparkline + delta + alert state), AlertCard
│   └── ai/                   ← ConciergePanel, message bubbles, streaming indicator
│
└── lib/
    ├── conciergeContext.ts    ← Serialises live store state into Groq system prompt
    └── utils.ts               ← formatINR, scoreColor, trendColor, cn, CHART_COLORS
```

### Data Flow

```
dataEngine.ts (runs once at import)
    ↓  generates HospitalDataset
    ↓  (doctors, revenue, patients, beds, claims, ER, assets, safety, ops, staff,
    ↓   KPI timeline, alerts, forecasts, dept summaries, payer summaries)
    ↓
Zustand stores (split by domain)
    ↓
Module components (read from stores via selectors)
    ↓
ECharts / KPICards / AlertCards (render)

User question → buildConciergeContext() → Groq API (streaming) → ConciergePanel token-by-token
```

**Rule**: No module generates its own data. All numbers come from `dataEngine.ts` via stores. This prevents modules from contradicting each other — the AI Concierge would catch inconsistencies instantly.

---

## Data Layer

### Hospital Configuration

The hospital is defined once in `dataEngine.ts` as `HOSPITAL_CONFIG`:

- **Name**: Apex Multispecialty Hospitals, Hyderabad
- **Beds**: 450 total, 72 ICU, 12 Operating Theaters
- **Accreditation**: NABH (yes), JCI (no)
- **Departments** (9): Cardiology, Orthopaedics, Neurology, Oncology, Nephrology, Obstetrics & Gynae, Emergency, Critical Care, General Medicine
- **Assets** (7): 2× MRI, 2× CT Scanner, PET-CT, Cath Lab, Dialysis Unit (12-bed)
- **Payers** (9): Star Health, HDFC Ergo, Niva Bupa, New India Assurance, Ayushman Bharat PM-JAY, CGHS, ESI, Care Health, Self Pay

### Data Engine Parameters

| Parameter | Value |
|---|---|
| History window | 90 days of daily records |
| Seed | 42 (deterministic — same data on every reload) |
| Avg daily revenue | ₹42,00,000 |
| Monthly revenue target | ₹13,00,00,000 |
| Base bed occupancy | 74% |
| Base ICU occupancy | 82% |
| Base claim approval rate | 87% |
| Base ER wait time | 22 minutes |
| Base patient satisfaction | 4.1 / 5 |
| Base ALOS | 4.2 days |
| Base readmission rate | 6.4% |
| Base HAI rate | 2.1 per 1,000 patient days |

### Seasonality

Four demand multipliers applied by month to simulate Indian hospital patterns:

| Pattern | Peak | Trough |
|---|---|---|
| Cardiac | Nov–Feb (cold-weather effect) | Aug |
| Trauma | Oct–Nov (Diwali/festive season road accidents) | Jan–Sep |
| Infectious Disease | Jul–Sep (monsoon — dengue, malaria) | Jan–Feb |
| Elective | Jan, Mar (post-holiday), Nov | Jun–Aug |

### Crisis Event

A dengue surge is baked into the 90-day window at days 18–24 ago:
- ER load: 1.6× baseline volume
- Revenue: −18% during the window
- Downstream: delayed elective admissions, ICU congestion, increased delayed discharge count

This is what the AI Concierge references when asked about historical anomalies.

For full metric definitions and formulas, see [`METRICS.md`](../METRICS.md).

---

## Design System

The visual language is defined once in `tailwind.config.ts` as named tokens. No arbitrary values in components.

### Color Tokens

| Token | Hex | Usage |
|---|---|---|
| `bg-base` | `#080B14` | Page background — blue-black, not pure black |
| `bg-surface` | `#0D1117` | Card background |
| `bg-elevated` | `#131B2E` | Hover states, card gradient end |
| `accent` | `#06B6D4` | **One accent colour** — used only for the most critical number per card |
| `positive` | `#10B981` | Revenue up, healthy metrics |
| `warning` | `#F59E0B` | Approaching thresholds |
| `critical` | `#EF4444` | Breached thresholds, urgent alerts |
| `text-primary` | `#F8FAFC` | Main readable text |
| `text-secondary` | `#94A3B8` | Labels, subtitles |
| `text-muted` | `#475569` | Timestamps, minor labels |
| `border` | `rgba(255,255,255,0.06)` | Card borders — barely visible |

### Alert Severity → Color Mapping

| Severity | Color |
|---|---|
| `info` | `text-accent` (cyan) |
| `warning` | `text-warning` (amber) |
| `critical` | `text-critical` (red) |
| `emergency` | `text-critical` + pulsing dot |

### Typography

- Font: **Inter**
- All data numbers: `font-variant-numeric: tabular-nums` for column alignment
- KPI headline numbers: `text-4xl font-bold tracking-tight`

### Motion

- KPI count-up animation on load
- ECharts data draws on mount (native ECharts animation)
- Alerts slide in from the right
- Chart data updates via `setOption` with `notMerge: false` — no chart reinitialise, no flicker
- AI Concierge border pulses while streaming

---

## Setup

### Prerequisites

- Node.js 18+
- A free [Groq API key](https://console.groq.com) (required for the AI Concierge; the rest of the dashboard works without it)

### Installation

```bash
cd hospital-ceo-dashboard
npm install
```

### Environment Variables

Create a `.env` file in the `hospital-ceo-dashboard/` directory:

```env
VITE_GROQ_API_KEY=your_groq_api_key_here
```

Without this key, all 11 dashboard modules work normally. Only the AI Concierge panel will show an error message when you try to send a question.

### Running Locally

```bash
npm run dev
```

The app starts at `http://localhost:5173`.

### Build for Production

```bash
npm run build
npm run preview
```

---

## Customising the Hospital

To model a different hospital, edit `HOSPITAL_CONFIG` and `ENGINE_CONFIG` in `src/data/dataEngine.ts`:

```typescript
// Change the hospital identity
export const HOSPITAL_CONFIG: HospitalConfig = {
  name: 'Your Hospital Name',
  city: 'Mumbai',
  totalBeds: 600,
  icuBeds: 100,
  // ...departments, assets, payers
}

// Change baseline performance parameters
baseline: {
  averageDailyRevenueINR: 5_500_000,
  targetMonthlyRevenueINR: 165_000_000,
  baseBedOccupancyPct: 0.78,
  // ...
}
```

Change `seed: 42` to any other number to regenerate a completely different scenario while keeping the same hospital config.

---

## AI Concierge — Example Questions

The concierge has access to today's full KPI snapshot, alert history, department revenue rankings, and payer performance. Sample questions it can answer well:

- *"Why did revenue decline last week?"*
- *"Which department has the worst claim rejection rate?"*
- *"What is causing the ICU to stay above 90%?"*
- *"Which payer is giving us the most trouble?"*
- *"Should we expand Cardiology OT slots?"*
- *"What is our biggest operational risk right now?"*
- *"How much revenue is blocked in pending insurance claims?"*

The model is `llama-3.3-70b-versatile` at temperature 0.3 — it gives specific, data-referenced answers, not generic advice.

---

## Supporting Documents

| File | Contents |
|---|---|
| [`METRICS.md`](../METRICS.md) | All 35+ metrics — which are industry-standard (NABH/JCI) and which are custom-formulated, with explicit formulas |
| [`schema.md`](../schema.md) | Full TypeScript type definitions for every data entity |
| [`PLAN.md`](../PLAN.md) | Product vision, build phases, architectural decisions, and design system rationale |
