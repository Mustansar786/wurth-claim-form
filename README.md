# WPS Expense Claim — Prototype

Responsive web app prototype for **Würth Professional Solutions** expense claims: multi-currency lines → AED, receipt capture/upload with client-side compression, draft autosave, Finance queue, PDF + Excel export.

## Stack

- **Frontend:** React (Vite), React Router
- **Backend:** Node.js, Express
- **Database:** MongoDB

## Prerequisites

- Node.js 20+ (21 works)
- MongoDB running locally (`mongod`)

## Setup

```bash
# from repo root
npm run install:all

# start MongoDB if needed, then seed demo users
npm run seed --prefix server
```

## Run

Terminal 1 — API:

```bash
npm run dev --prefix server
```

Terminal 2 — UI:

```bash
npm run dev --prefix client
```

Open http://localhost:5173

## Demo accounts

| Role     | Email                     | Password      |
|----------|---------------------------|---------------|
| Claimant | ahmed.ali@wps-gulf.com    | Claimant123!  |
| Claimant | sara.khan@wps-gulf.com    | Claimant123!  |
| Finance  | finance@wps-gulf.com      | Finance123!   |
| Approver | manager@wps-gulf.com      | Manager123!   |

Sign-in is restricted to `@wps-gulf.com` and `@wurth.com`.

## Flow to demo

1. Log in as claimant → **New claim**
2. Add lines under categories A–F; pick currency (USD/EUR/TL/CNY/AED); AED amount updates automatically
3. Attach receipts (camera on mobile / drag-drop on desktop); images are compressed client-side
4. Draft autosaves; **Submit to Finance** locks the claim and assigns a reference number
5. Log in as Finance → review queue, download PDF, export Excel, approve / reopen

## Currency settings

Rates live in MongoDB (not hardcoded). Open **Currency settings** in the nav:

- Anyone signed in can **view** rates
- **Finance / Approver** can **edit** USD / EUR / TL / CNY → AED (AED is always 1)
- Drafts and new submits use the latest saved rates; submitted claims keep the rate snapshotted on each line

## Notes (prototype)

- Email to Finance / claimant is **simulated** in the submit response; claims appear in the in-app Finance queue
- Submitted claims are immutable until Finance **reopens** them
- HEIC files are converted to JPEG in the browser when possible
