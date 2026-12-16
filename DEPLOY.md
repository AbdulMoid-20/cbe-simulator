# Deploying everything on Vercel (one project)

## 1. Database — MongoDB Atlas (free)
Create a free cluster, a database user (letters and numbers only in the password), and under Network Access choose
"Allow access from anywhere" (Vercel's addresses change). Copy the connection string and add the database name:
`mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/icma_cbe?retryWrites=true&w=majority`
Pick an Atlas region close to your Vercel function region (Vercel project → Settings → Functions shows/sets the region).

## 2. Put the code on GitHub
Create a private repository and push this folder. `.gitignore` already excludes secrets and node_modules.

## 3. Load the data (once, from your computer)
Put the Atlas connection string in `.env.local`, then:

    npm install
    npm run seed:o1
    npm run seed:o1-questions
    npm run create-admin -- you@example.com 'YourPass#1'

## 4. Deploy
Vercel → Add New → Project → import the repository (it detects Next.js; no build settings to change).
Add these Environment Variables (Production), then Deploy:

| Name | Value |
|---|---|
| MONGO_URI | the Atlas connection string from step 1 |
| JWT_ACCESS_SECRET | a long random string (48+ characters) |
| CRON_SECRET | another long random string |
| CLIENT_ORIGIN | optional: your final site URL (used in password-reset links) |

Then open your site, log in as admin, and approve + publish the questions.

## 5. Auto-submitting abandoned exams
A student who closes the browser mid-exam is submitted automatically when they (or the scheduled sweep) next touch the exam.
`vercel.json` runs the sweep once a day, because the free Hobby plan only allows daily cron jobs.
For a faster sweep, add a free external scheduler (e.g. cron-job.org) that calls
`https://YOUR-SITE/api/v1/cron/sweep` every 5 minutes with the header `Authorization: Bearer YOUR_CRON_SECRET`.
On a Pro plan you can instead change the schedule in `vercel.json` to `* * * * *`.

## Things to know
* **Vercel Hobby is for non-commercial personal use only.** If you will charge students or run this as a business, use Vercel Pro (or another host).
* Password-reset links are printed to the function logs (Hobby keeps about 1 hour of logs). Connect an email service in `server/utils/mailer.js` before real users rely on "forgot password".
* The login rate limit is kept in memory per function instance, so it is a soft limit on Vercel. For strict limits add a shared store (e.g. Upstash Redis).
* Free Atlas: 512 MB storage, 100 operations/second. Idle free clusters can be paused; resume from the Atlas dashboard.
* Before real use: confirm the pass mark and negative-marking rules with ICMA and set them in Admin → Settings.
