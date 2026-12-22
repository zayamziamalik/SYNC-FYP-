# Sync Frontend (`syncfrontend`)

React + TypeScript + Vite SPA for:

- public pages (landing/auth)
- influencer dashboard
- business dashboard
- site-admin login + portal.

## Tech stack

- React 19
- React Router 7
- TypeScript
- Vite 7
- Tailwind CSS 4
- Axios

## Scripts

- `npm run dev`
- `npm run build`
- `npm run preview`
- `npm run lint`

## Environment

Create `.env` in this folder:

```env
VITE_API_BASE_URL=http://localhost:8000
```

The app uses this value in `src/services/api.ts` as Axios `baseURL`.

## Routes

From `src/App.tsx`:

- `/`
- `/login`
- `/register`
- `/influencer/dashboard` (protected, influencer only)
- `/business/dashboard` (protected, business only)
- `/admin/login`
- `/admin/portal` (protected by site-admin token)

## Main modules

- `src/contexts/AuthContext.tsx`: app-user auth state.
- `src/components/layout/ProtectedRoute.tsx`: business/influencer route guard.
- `src/components/layout/SiteAdminRoute.tsx`: site-admin route guard.
- `src/services/api.ts`: request/response interceptors, app token + site-admin token handling.
- `src/services/siteAdminAuth.ts`: site-admin login token storage.
- `src/services/siteAdmin.ts`: admin portal API client.
- `src/services/collaboration.ts`: collab, payment, reveal, completion, credit purchase calls.

## Dashboard capabilities currently implemented

### Business dashboard

- profile management
- creator search and ranked results
- credit-charged match requests
- reveal creator identity before sending collab request
- collaboration negotiation and response flow
- demo payment initiation
- mark collaboration complete
- dedicated credits tab with plan cards and transaction history.

### Influencer dashboard

- collaboration inbox and negotiation response
- reveal brand identity in collaboration (credit spend)
- mark collaboration complete
- payouts tab (summary + filters + payout table)
- dedicated credits tab with plan cards and transaction history.

### Site admin portal

- secure login at `/admin/login`
- overview stats
- user management (edit/delete via modal form)
- payments list with:
  - completion/date filters
  - timezone-aware date filtering support
  - top summary cards
  - release payout action.

## Build

```bash
npm run build
```

Build output goes to `dist/`.
