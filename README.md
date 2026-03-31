# UA Market Manage Frontend

> Internal frontend for marketing managers to create and manage advertising campaigns across Facebook and Google.

---

## Overview

UA Market Manage Frontend is the unified workspace for marketing managers to operate paid media campaigns across multiple advertising platforms. Instead of switching between Facebook Ads Manager and Google Ads, users can manage campaigns, ad sets, and creatives from a single interface.

The application supports the full campaign lifecycle: creating and publishing campaigns, monitoring performance metrics on the dashboard, managing marketing budgets, and leveraging AI-powered suggestions via the machine learning module. An admin area provides workspace configuration, user management, and system settings.

Authentication is handled via Microsoft Azure Active Directory (MSAL), making it suitable for enterprise internal use. The app is available both as a web application and as a Tauri-packaged desktop application.

---

## Tech Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| Frontend | Next.js 15, React 19, TypeScript | App Router |
| Styling | Tailwind CSS v4, shadcn/ui, Radix UI | Component library |
| Data Tables | AG Grid v33 | Campaign/adset listing |
| Charts | Recharts | Performance metrics |
| Auth | Azure MSAL (`@azure/msal-react`) | Enterprise SSO |
| HTTP | axios | Calls multiple backend services |
| Desktop | Tauri v2 | Optional desktop wrapper |
| E2E Tests | Cypress | |
| Package Manager | pnpm | |
| Node | 22 | |

---

## Getting Started

### Prerequisites

- Node.js 22+
- pnpm
- Access to the internal backend APIs (requires VPN or internal network)
- Azure AD credentials (contact your admin)

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd p25002_the_creator

# Install dependencies
pnpm install

# Copy environment variables
cp .env.np.local.example .env.np.local
# Edit .env.np.local and fill in required values
```

### Running Locally

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Running Tests

```bash
# E2E tests (requires dev server running)
pnpm cypress open
```

### Building

```bash
# Local build
pnpm build

# Environment-specific builds
pnpm build-qc          # QC environment
pnpm build-dev         # Dev environment
pnpm build-production  # Production (also bumps version)
```

---

## Project Structure

```
p25002_the_creator/
├── src/
│   ├── app/
│   │   ├── (private)/        # Authenticated routes
│   │   │   ├── admin/        # Admin management
│   │   │   ├── budget-manage/# Budget planning
│   │   │   ├── dashboard/    # Performance overview
│   │   │   ├── fb/           # Facebook campaigns
│   │   │   ├── gg/           # Google campaigns
│   │   │   ├── machine/      # AI automation
│   │   │   └── profile/      # User profile
│   │   └── login/            # Public login page
│   ├── components/           # Shared UI components
│   ├── features/             # Feature-scoped logic
│   ├── hooks/                # Shared React hooks
│   ├── lib/                  # Utilities, API clients
│   └── providers/            # React context providers
├── cypress/                  # E2E tests
├── src-tauri/                # Tauri desktop config
├── docs/
│   ├── user/USER_GUIDE.md
│   └── technical/
├── PRD.md                    # Product requirements (source of truth)
├── TODO.md                   # Project backlog
└── CLAUDE.md                 # Claude AI instructions
```

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Yes | Base URL for the primary backend API |
| `NEXT_PUBLIC_AZURE_CLIENT_ID` | Yes | Azure AD app client ID |
| `NEXT_PUBLIC_AZURE_TENANT_ID` | Yes | Azure AD tenant ID |
| `NEXT_PUBLIC_AZURE_REDIRECT_URI` | Yes | OAuth redirect URI |

See `.env.np.local.example` for all available variables.

---

## Deployment

The application is deployed via Docker. Environment-specific Dockerfiles are provided:

- `Dockerfile.dev` — development environment
- `Dockerfile.qc` — QC/testing environment
- `Dockerfile.staging` — staging environment
- `Dockerfile.production` — production environment

---

## License

Proprietary — internal use only
