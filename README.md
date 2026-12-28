# Campus Departures

A railway timetable for discovering and booking campus events. This portfolio demo uses fictional events and venues. It is not an official university service.

![Local departures board](docs/board.png)

[360px layout](docs/mobile.png) · [QR pass](docs/pass.png) · [Attendee dialog](docs/admin.png) · [Interview guide in Hinglish](INTERVIEW.md)

## Take a tour

1. Choose **Try as Student**, open a ticket, register and look in **My Passes**. For a reusable account, use **Sign in → Create student account**.
2. Log out and choose **Try as Admin**. Review counts and download a masked CSV. Create, edit and delete your own private test event. Shared events are protected on the server.
3. Each demo click creates a new identity. Save a normal login for repeat visits. QR codes encode a booking UUID. There is no gate scanner or check-in enforcement.

## Architecture

```mermaid
flowchart TD
  U["Browser"] --> V["Vercel · React and Vite"]
  V --> T["Tailwind, GSAP and Framer Motion"]
  U -->|HTTPS and bearer token| S["Render · Spring Security"]
  S --> A["Auth · BCrypt and JWT"]
  S --> E["Events · validation and transactions"]
  A --> J["Spring Data JPA"]
  E --> J
  J --> P["Neon · PostgreSQL"]
```

This diagram shows the intended hosting arrangement. Screenshots are from a local production build.

- Public GET /health, /events and /events/{id}. The browser caches the last public list. A first visit needs a network response.
- POST /auth/signup, /auth/login and /auth/demo/{role} issue a one-hour JWT. The browser keeps it in sessionStorage. Logging out removes the local copy. Only the configured frontend origin gets CORS permission.
- Students POST /events/{id}/register and GET /passes. The transaction locks the event before counting capacity, rejects past or duplicate bookings and commits the booking and counter together. PostgreSQL also enforces a unique event/student pair. Admin edits and deletes take the same lock.
- Admins POST /events, PUT or DELETE /events/{id}, and GET /events/{id}/attendees or /events/{id}/attendees.csv. Deletion also removes related passes. Only real admins can view actual attendee emails and codes.
- All times represent Asia/Kolkata local time. Twelve events are generated relative to the first start with an empty event table. Existing MySQL rows are not imported. Create fresh events once the seeded timetable passes.

## Local setup

Install JDK 17, Node 22.12+ and PostgreSQL. Create a database named campus and a dedicated role with schema creation rights. From the repository root in Bash or Git Bash, copy the template and edit the ignored copy. Use shell-safe quoted values.

```bash
cp .env.example .env
openssl rand -hex 48
```

Put the generated value in JWT_SECRET. Set DB_URL to a JDBC URL, DB_USER and DB_PASSWORD separately. Leave ADMIN_EMAIL and ADMIN_PASSWORD blank for demos or set both for a real local admin with a unique password of 12–72 ASCII characters. These variables are server-only. Never commit .env.

Terminal one, from the root

```bash
set -a
source .env
set +a
cd backend_campus_event/campus-portal
sh mvnw clean package
java -jar target/campus-portal-0.0.1-SNAPSHOT.jar
```

Terminal two, from the root

```bash
cd web
npm ci
npm test
VITE_API_URL=http://localhost:8080 npm run build
VITE_API_URL=http://localhost:8080 npm run dev
```

Open http://localhost:5173 and http://localhost:8080/health. Windows PowerShell users can set environment variables in the IDE and use mvnw.cmd. The project targets Java 17. Local verification used JDK 21 with release 17. Maven tests run against isolated H2, including four concurrent last-seat requests. A separate local PostgreSQL and Chromium run verified the UI, CSV and last-seat race.

## Free hosting checklist

Use the v2 branch until live acceptance checks pass. Stop if asked for a payment method or a paid plan.

1. In [Neon](https://console.neon.tech), open campus-departures → Connect. Select the default branch and neondb. Turn off pooling. Copy the direct host, role and password privately. The JDBC form is `jdbc:postgresql://HOST/neondb?sslmode=verify-full&sslfactory=org.postgresql.ssl.DefaultJavaSSLFactory`. Substitute the direct host. Do not embed credentials in that URL.
2. In [Render](https://dashboard.render.com), select My Workspace → New → Web Service → Git provider → manishyadav73/campus-Event. Pick v2, Singapore, Docker, root directory `backend_campus_event/campus-portal`, Dockerfile `./Dockerfile`, context `.`, Free instance, health path `/health`. Set DB_URL, DB_USER, DB_PASSWORD and a fresh random JWT_SECRET in Environment. Use `https://campus-departures.invalid` as a temporary FRONTEND_ORIGIN to block cross-origin browser access until Vercel assigns the real domain. No admin credentials are needed for demos. Deploy and check /health.
3. In [Vercel](https://vercel.com/new), use a personal Hobby account. Import the repository with root directory web and Vite preset. Choose v2 for the deployment. If the import screen defaults to main, use Project Settings → Environments → Production → Branch Tracking to select v2 and redeploy that branch. Set only VITE_API_URL to the Render HTTPS origin with no trailing slash. SPA rewrites live in web/vercel.json.
4. Copy the exact Vercel production origin, with no slash or path, into Render → Environment → FRONTEND_ORIGIN. Save and redeploy. Check sign-up, logout, login, registration, QR after reload, demo roles, attendee CSV, private event CRUD and shared event denial. Verify mobile, keyboard, reduced motion and Lighthouse before merging. Switch both services to main after acceptance.

[Neon limits](https://neon.com/pricing) · [Render sleep and shared hours](https://render.com/docs/free) · [Vercel Hobby limits](https://vercel.com/docs/plans/hobby)

Render can sleep after 15 idle minutes. Cold starts may take about a minute. This is a portfolio configuration. Before real campus use, add rate limits, scheduled demo cleanup, verified accounts, migrations, auditing and backups. Demo students currently consume real seats and their bookings persist after logout. Schema updates use Hibernate update by default.

## Exposed legacy MySQL password

Rotate it immediately in MySQL Workbench → Administration → Users and Privileges → select the affected account and host → Login → enter a new unique password twice → Apply. Rotate any reused credentials and update existing clients. Removing the string on v2 does not remove it from main or earlier commits.

For a history rewrite, coordinate with all contributors first, back up the repository securely and pause pushes. Install git-filter-repo 2.47 or later. In a fresh mirror, use a private file outside the clone with one line containing `literal:` followed by the old password, then `==>REDACTED`. Create that file in a private editor, never in a shell command or a commit.

```bash
git clone --mirror https://github.com/manishyadav73/campus-Event.git campus-clean.git
cd campus-clean.git
git filter-repo --sensitive-data-removal --replace-text ../private-replacements.txt
git remote -v
```

Inspect rewritten refs and run a secret scan. If origin was removed, restore it with `git remote add origin https://github.com/manishyadav73/campus-Event.git`. Only after explicit team approval and a final remote-change check, `git push --force --mirror origin` replaces remote history and can delete remote refs. Restore branch protections, remove the private file, have contributors re-clone and coordinate fork cleanup. Follow [GitHub guidance](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository) for cached refs. No history rewrite was performed.
