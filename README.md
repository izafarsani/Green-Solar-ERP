# Green Solar ERP

Full-stack Solar ERP starter focused on **CRM (Leads & Site Surveys)**.

## Tech Stack

- **Frontend:** React + Vite + TypeScript + Tailwind CSS + **TanStack Query**
- **Backend:** Node.js + **Express** + TypeScript + Zod
- **Database & ORM:** **PostgreSQL** + **Prisma ORM**
  - Local: **pgAdmin 4** / local PostgreSQL
  - Production: **Railway PostgreSQL**
- **Caching:** Cloud **Redis via Upstash** (`@upstash/redis`, gracefully falls back when unconfigured)

## Project Structure

```text
Green-Solar-ERP/
├── backend/       # Express API, Prisma schema, seed, Upstash Redis client
└── frontend/      # React + Vite + TanStack Query UI
```

## Local Setup

### 1. Create the Database in pgAdmin 4
1. Open **pgAdmin 4** and connect to your local PostgreSQL server.
2. Right-click **Databases** → **Create** → **Database...**
3. Name it `green_solar_erp` and click **Save**.

### 2. Configure & Run Backend
```powershell
cd backend
copy .env.example .env
# Edit .env with your pgAdmin 4 PostgreSQL password (and optional Upstash Redis credentials)
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```
API runs at `http://localhost:5000` (health check: `GET /api/health`).

### 3. Configure & Run Frontend
```powershell
cd frontend
copy .env.example .env
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.

## Upstash Cloud Redis (Optional in Dev)
1. Create a free Redis database at [upstash.com](https://upstash.com).
2. Copy the **REST URL** and **REST Token** into `backend/.env`:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
3. If left blank, the API still runs normally and skips caching.

## Deployment

### Backend + PostgreSQL (Railway)
1. Create a Railway project and add a **PostgreSQL** service.
2. Add your GitHub repo service with **Root Directory** set to `backend`.
3. Set environment variables:
   - `DATABASE_URL` (from Railway PostgreSQL service)
   - `FRONTEND_URL` (your Vercel frontend URL)
   - `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`
4. Build command: `npm run build`
5. Start command: `npx prisma migrate deploy && npm start`

### Frontend (Vercel)
1. Import the GitHub repo in Vercel with **Root Directory** set to `frontend`.
2. Set environment variable:
   - `VITE_API_URL` (your Railway backend URL, e.g. `https://your-api.up.railway.app`)
3. Deploy.
