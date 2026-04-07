# Payment Tracker System

An internal full-stack web application for managing vendor, KOL, and seeder payments across multiple departments.

## Tech Stack

- **Framework**: Next.js 14 (App Router, TypeScript)
- **UI**: Tailwind CSS + shadcn/ui (Radix UI primitives)
- **Auth**: NextAuth.js with Google OAuth + Google Group-based role detection
- **Database**: PostgreSQL with Prisma ORM
- **File Storage**: Google Drive API v3
- **Email**: Resend (transactional)
- **Hosting**: Vercel

---

## Quick Start

### 1. Clone & Install

```bash
git clone <repository-url>
cd payment-list-tracking-system
npm install
```

### 2. Configure Environment Variables

```bash
cp .env.example .env
```

Fill in all values in `.env` (see [Environment Variables](#environment-variables) below).

### 3. Set Up Database

```bash
# Apply schema to your PostgreSQL database
npx prisma migrate dev --name init

# (Optional) Open Prisma Studio
npx prisma studio
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Sign in with a Google account belonging to one of the configured groups.

---

## Environment Variables

Copy `.env.example` to `.env` and configure:

| Variable | Description |
|---|---|
| `NEXTAUTH_URL` | Full URL of your app (e.g. `https://yourapp.vercel.app`) |
| `NEXTAUTH_SECRET` | Random secret. Generate: `openssl rand -base64 32` |
| `GOOGLE_CLIENT_ID` | Google OAuth 2.0 Client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth 2.0 Client Secret |
| `GOOGLE_DRIVE_FOLDER_ID` | ID of root Google Drive folder for invoices |
| `GOOGLE_SERVICE_ACCOUNT_KEY` | Full JSON of Google service account key (single line) |
| `GOOGLE_ADMIN_EMAIL` | (Optional) Domain admin email for Google Group lookup |
| `DATABASE_URL` | PostgreSQL connection string |
| `RESEND_API_KEY` | Resend API key for transactional emails |
| `ENCRYPTION_KEY` | 64-char hex string (32 bytes) for AES-256. Generate: `openssl rand -hex 32` |
| `DEPT_GROUP_MARKETING` | Google Group email for Marketing department |
| `DEPT_GROUP_PARTNERSHIPS` | Google Group email for Partnerships department |
| `FINANCE_GROUP_EMAIL` | Google Group email for Finance role |
| `MANAGEMENT_GROUP_EMAIL` | Google Group email for Management role |
| `FORM_LINK_EXPIRY_DAYS` | Days before vendor form links expire (default: 7) |
| `NEXT_PUBLIC_APP_URL` | Public app URL for generating shareable links |
| `CRON_SECRET` | (Optional) Bearer token for securing the cron endpoint |

---

## Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Enable the **Google+ API** and **Admin SDK API**
3. Go to **APIs & Services → Credentials → Create OAuth 2.0 Client ID**
   - Application type: **Web application**
   - Authorized redirect URI: `https://yourapp.vercel.app/api/auth/callback/google`
4. Copy **Client ID** and **Client Secret** to `.env`

---

## Google Drive Setup

### Service Account

1. Go to **IAM & Admin → Service Accounts** → Create service account
2. Create a JSON key and download it
3. Paste the entire JSON as a single line in `GOOGLE_SERVICE_ACCOUNT_KEY`
4. Share your Google Drive root folder with the service account email

### Domain-Wide Delegation (for Google Groups auto-detection)

1. Enable **Admin SDK Directory API** in Google Cloud Console
2. In [Google Admin Console](https://admin.google.com) → **Security → API Controls → Domain-wide Delegation**
3. Add the service account Client ID with scope:
   `https://www.googleapis.com/auth/admin.directory.group.readonly`
4. Set `GOOGLE_ADMIN_EMAIL` to a domain admin's email

> Without DWD, users are assigned `DEPARTMENT_USER` by default. Use Super Admin panel to manually assign roles.

---

## Role & Permission System

| Role | Configured By | Access |
|---|---|---|
| `DEPARTMENT_USER` | `DEPT_GROUP_MARKETING` / `DEPT_GROUP_PARTNERSHIPS` | `/internal` — own department only |
| `FINANCE_USER` | `FINANCE_GROUP_EMAIL` | `/finance` — all departments |
| `MANAGEMENT_USER` | `MANAGEMENT_GROUP_EMAIL` | `/finance` — read + approve payment schedules |
| `SUPER_ADMIN` | Manually assigned via DB | Full access + user management |

---

## Application Routes

### Public
- `GET /form/[token]` — Vendor submission form (no auth required)

### Internal (Department Users)
- `GET /internal` — Dashboard with KPI cards
- `GET /internal/requests` — Payment requests with side panel
- `GET /internal/new-request` — Create request + generate vendor form link
- `GET /internal/invoices` — Invoice grid organized by month

### Finance & Management
- `GET /finance` — KPI overview + activity log
- `GET /finance/requests` — All requests across all departments
- `GET /finance/workflow/pending` — Finance review queue → send to management
- `GET /finance/workflow/approved` — Management schedules payments + finance marks paid
- `GET /finance/reports` — Payment history + CSV/Excel export
- `GET /finance/settings` — Notification configuration reference

### API
- `POST /api/form/submit` — Public vendor form submission
- `GET|POST /api/requests` — List/create payment requests
- `GET|PATCH /api/requests/[id]` — View/update a single request
- `POST /api/finance/send-to-management` — Forward to management queue
- `POST /api/finance/schedule-payment` — Management approves + schedules
- `POST /api/finance/mark-paid` — Finance marks as paid
- `GET /api/finance/export` — Export CSV/Excel
- `GET /api/cron/check-expiring-forms` — Daily cron for expiry notifications

---

## Security & Compliance

- All routes except `/form/[token]` require Google OAuth authentication
- Sensitive fields (`ic_number`, `tin_number`, `bank_account_number`) encrypted with **AES-256-GCM**
- All status changes and approvals logged to `AuditLog` table
- Vendor form links expire after configurable days
- Malaysian PDPA compliance: raw sensitive values never logged

---

## Deployment (Vercel)

1. Push to GitHub, import in Vercel Dashboard
2. Add all environment variables
3. Add `vercel.json` for daily cron:

```json
{
  "crons": [{
    "path": "/api/cron/check-expiring-forms",
    "schedule": "0 9 * * *"
  }]
}
```

4. Run `npx prisma migrate deploy` in a build step or manually

---

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── auth/[...nextauth]/    # NextAuth handler
│   │   ├── requests/              # Payment request CRUD
│   │   ├── form/submit/           # Public vendor form submission
│   │   ├── finance/               # Finance workflow actions + export
│   │   ├── admin/                 # Super admin endpoints
│   │   └── cron/                  # Scheduled jobs
│   ├── auth/                      # Sign in / error pages
│   ├── form/[token]/              # Public vendor form
│   ├── internal/                  # Department user dashboard
│   └── finance/                   # Finance/management dashboard
├── components/
│   ├── ui/                        # shadcn/ui components
│   └── shared/                    # Shared layout components
├── hooks/                         # use-toast hook
├── lib/
│   ├── auth.ts                    # NextAuth configuration
│   ├── auth-helpers.ts            # Server-side auth utilities
│   ├── audit.ts                   # AuditLog helper
│   ├── email.ts                   # Resend email notifications
│   ├── encryption.ts              # AES-256-GCM encrypt/decrypt
│   ├── form-token.ts              # Vendor form token utilities
│   ├── google-drive.ts            # Google Drive API integration
│   ├── prisma.ts                  # Prisma client singleton
│   ├── role-mapping.ts            # Google Group → UserRole mapping
│   └── utils.ts                   # formatCurrency, formatDate, etc.
├── middleware.ts                   # Route protection
prisma/
└── schema.prisma                  # Full database schema
.env.example                       # Environment variable template
```
