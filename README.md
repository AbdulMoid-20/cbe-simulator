# ICMA CBE Simulator — OL-1 (O1) — single Next.js project for Vercel

The website (Next.js) and the API (Express, in `server/`) are one project. The API is served at `/api/v1/*`
by one route, `pages/api/v1/[...path].js`, so there is nothing separate to host. Database: MongoDB (Atlas free tier works).

## Run locally
You need Node.js 20+ and a MongoDB replica set: either a free MongoDB Atlas cluster, or `docker compose up -d` (uses docker-compose.yml).

    cp .env.example .env.local        # fill in MONGO_URI, JWT_ACCESS_SECRET, CRON_SECRET
    npm install
    npm run seed:o1                   # syllabus (22 chapters), exam settings
    npm run seed:o1-questions         # 35 practice questions (status: in review)
    npm run create-admin -- you@example.com 'YourPass#1'
    npm run dev                       # http://localhost:3000

Log in as the admin → Questions → approve and publish all 35 (tick all, Approve; then Published). Then sign up as a student.

## Tests
    npm run build && npm start        # in one terminal
    ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='YourPass#1' npm run test:e2e    # 54 checks, run against a development database
Login/signup are rate-limited (20 per 15 minutes per address), so wait or restart the server between repeated test runs.

See DEPLOY.md to put it online on Vercel.
