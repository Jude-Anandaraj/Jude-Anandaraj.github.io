# JGR Studios — COMP229 Assignment 3 (MERN)

The JGR Studios portfolio (originally a static HTML/CSS/JS site) converted into a full MERN application:

- **MongoDB + Mongoose** for users, projects, qualifications (education), public contact channels and private contact-form inquiries
- **Express 5** REST API with **JWT authentication** (HttpOnly cookie, Bearer header also accepted)
- **React 19 + Vite + React Router** front end that keeps the original JGR look and interactions
- **Role-based access**: `admin` has full CRUD, `user` can only view, guests can view and send the contact form

## Live site

**https://jude-anandaraj.github.io**

| Part | Hosted on | How it updates |
|---|---|---|
| React site (`client/`) | GitHub Pages | `.github/workflows/pages.yml` builds it on every push to `main`, with `VITE_API_URL=https://jgr-studios.onrender.com` |
| Express API (`server/`) | Render (`render.yaml`) | Render redeploys on every push to `main` |
| Database | MongoDB Atlas, project "JGR Studios Portfolio" | — |

The site and the API are on different domains, so the browser keeps the sign-in token and sends it as
`Authorization: Bearer` (the cookie is still used when the site and API share a domain, e.g. local dev).
Browser games live in `client/public/games/` and are served as plain files (Hush: `/games/hush/`).

---

## 1. Requirements

- Node.js 20 or newer (tested on Node 24.20 / npm 11.19)
- A MongoDB database (MongoDB Atlas or local `mongod`)

## 2. Setup (Windows PowerShell)

```powershell
cd JGR_Studios_COMP229_Assignment3

# Install the server and client packages
npm install
npm install --prefix client

# Create your local settings file and edit it
Copy-Item .env.example .env
notepad .env
```

Fill in `.env`:

| Variable | Meaning |
|---|---|
| `PORT` | API port (default `3000`) |
| `NODE_ENV` | `development` or `production` |
| `MONGODB_URI` | Connection string, e.g. `mongodb+srv://USER:PASSWORD@cluster.mongodb.net/JGRstudio` or `mongodb://127.0.0.1:27017/JGRstudio` |
| `JWT_SECRET` | Long random string, 32+ characters |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `2h` |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The admin account created by the seed script |
| `CLIENT_ORIGIN` | React dev URL, `http://localhost:5180` |

Generate a JWT secret:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

If you use Atlas, add your IP under **Network Access**.

## 3. Seed the database

```powershell
npm run seed            # = seed:admin + seed:portfolio
```

- `seed:admin` creates the admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD` (password stored as a bcrypt hash).
  Running it again changes nothing. It never turns an existing regular user into an admin.
- `seed:portfolio` inserts the JGR projects, education entries and contact channels **only if they are missing**.
  It never overwrites or deletes anything.

## 4. Run

**Development** (API on 3000 with auto-restart + React on 5180 with hot reload):

```powershell
npm run dev
```

Open http://localhost:5180. Vite forwards `/api` and `/auth` to the API, so the login cookie works.

**Production style** (Express serves the built React app on one port):

```powershell
npm run build
$env:NODE_ENV = "production"; npm start
```

Open http://localhost:3000.

## 5. Tests

```powershell
npm test
```

Runs 46 API tests (Node's built-in test runner) against a **separate, temporary** database named `JGRstudio_test` (removed again when the tests finish)
on the same cluster, so the real `JGRstudio` data is never touched.

---

## 6. Pages

| Route | Who | What |
|---|---|---|
| `/` | everyone | Original one-page portfolio: hero (particles, typed role, HUD clock, count-up stats), Design Core, Featured Worlds, Play Online, In Active Blockout, Education, Contact |
| `/skills`, `/games`, `/upcoming`, `/education`, `/contact` | everyone | The home page, opened at that section. Old `/#section` links still work |
| `/play` | everyone | Browser games (Hush), playable without an account |
| `/projects` | everyone | All projects from MongoDB |
| `/assets` | everyone | 3D asset library (16 models, `<model-viewer>`, category filters, empty states). **Previews are open to everyone; downloading needs a signed-in account** |
| `/signin`, `/signup` | guests | Authentication forms with validation |
| `/profile` | signed in (user + admin) | **My Profile**: change name, email (needs current password) and password; own download history |
| `/admin` | admin only | **ADMIN COMMAND CENTER** — live totals, CRUD for Projects / Education / Contacts, Inquiries inbox, **Downloads** console (who downloaded what, 14-day chart, top items) |
| `/index.html`, `/assets.html` | — | Redirect to `/` and `/assets` (old static links) |
| anything else | — | 404 page |

Navigation changes with the session: guests see **Sign In**; signed-in accounts get an account menu
(name, role, **My profile**, Sign out); admins also see **Admin**.

### My Profile (`/profile`)

- **Personal details**: change name and email. Changing the email shows a "Current password" box and is
  rejected if the password is wrong or the email belongs to another account ("Email already exists").
- **Password & security**: current password + new password (strength meter) + confirm. After a change,
  every other session is signed out; the current one stays signed in with a fresh cookie.
- **Your downloads**: the games and 3D models this account downloaded.
- The role can never be changed from the profile.

### Member-only downloads

- **Guests** see every game / 3D model download as a locked **Sign in to download** button. It opens Sign In
  (or Sign Up) and returns to the same page afterwards.
- **Users** (signed in) can download. The server checks the JWT again on every download and records it.
- **Admin** sees a download-count badge on every public Download button and a **Downloads** tab in the
  Command Center with totals, a 14-day chart, the most downloaded items and a live feed.
- The game installer URL is never sent to guests or users by the API (only `hasDownload: true`).

## 7. API

All responses are JSON: `{ success, message?, data?, errors? }`.

### Auth

| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/auth/signup` | public | `{ name, email, password, confirmPassword }` → 201. Role is always `user`. Existing email → `409 "Email already exists"` |
| POST | `/auth/check-email` | public | `{ email }` → `{ available }`. Used by the Sign Up form to show "Email already exists" while typing |
| POST | `/auth/signin` | public | `{ email, password }` → sets HttpOnly `jgr_token` cookie, returns `{ user, token }`. Wrong password or unknown email → `401 "Email and password do not match"` |
| GET | `/auth/signout` | public | Clears the cookie |
| GET | `/auth/me` | signed in | Current user (used to restore the session after refresh) |
| PUT | `/auth/me` | signed in | `{ name, email, currentPassword? }` update own profile. Email change needs `currentPassword` (`400 "Current password is incorrect"`), taken email → `409` |
| PUT | `/auth/me/password` | signed in | `{ currentPassword, newPassword, confirmPassword }`. Signs out older sessions, re-issues this session's cookie |

### Resources

| Collection | GET list / GET `:id` | POST | PUT `:id` | DELETE `:id` |
|---|---|---|---|---|
| `/api/projects` | public | admin | admin | admin |
| `/api/qualifications` | public | admin | admin | admin |
| `/api/contacts` | public | admin | admin | admin |
| `/api/inquiries` | admin | **public** (contact form) | admin | admin |
| `/api/admin/stats` | admin | — | — | — |
| `/api/admin/downloads` | admin | — | — | — |
| `/api/health` | public | — | — | — |

### Downloads (signed in)

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/api/downloads/game/:id` | user or admin | Records the download, then `302` to the game installer. Guests get `401`. |
| GET | `/api/downloads/model?file=weapons/M416.glb&name=M416` | user or admin | Sends the `.glb` as an attachment. Only `.glb` files inside the assets folder are allowed (`400` otherwise). |
| GET | `/api/downloads/mine` | user or admin | The signed-in account's own download history (Profile page) |

There is no "delete all" route. Status codes: `400` validation / bad id, `401` not signed in or bad token,
`403` signed in but not admin, `404` not found, `409` duplicate email/slug.

Postman: sign in with `POST /auth/signin`, then either keep the cookie or send
`Authorization: Bearer <token>` with the token from the response.

## 8. Project structure

```
JGR_Studios_COMP229_Assignment3/
├── server/
│   ├── app.js / server.js        Express app + startup
│   ├── config/                   env loading (fails clearly if values are missing), database
│   ├── models/                   User, Project, Qualification, Contact, Inquiry
│   ├── middleware/               authenticate (JWT), authorizeAdmin (403), validateObjectId, errorHandler
│   ├── controllers/              auth, crudFactory, project, qualification, contact/inquiry, stats
│   ├── routes/                   auth, resource router, inquiries, admin
│   ├── scripts/                  seedAdmin.js, seedPortfolio.js, portfolioData.js
│   └── tests/api.test.js
├── client/
│   ├── public/                   original images, fonts, GLB models
│   └── src/
│       ├── api/api.js            fetch wrapper (credentials: include)
│       ├── context/AuthContext   session state
│       ├── components/           Navbar, Hero, Loader, Cursor, Modal, ProjectCard, sections, ProtectedRoute …
│       ├── pages/                Home, Assets, Projects, Education, Contact, SignIn/Up, NotFound
│       ├── admin/                AdminDashboard, ResourceManager, form definitions
│       ├── hooks/effects.js      reveal, tilt, magnetic, count-up, data loading
│       └── styles/               original style.css + assets.css, app.css for new parts
├── docs/screenshots/             screenshots from the automated browser run
├── .env.example
└── package.json
```

## 9. Security notes

- Passwords are hashed with bcrypt (12 rounds) and never returned by the API.
- The JWT is stored in an HttpOnly, SameSite=Lax cookie (Secure in production) so page scripts cannot read it.
- Every protected request re-loads the user from MongoDB, so a deleted account loses access immediately.
- Changing a password records `passwordChangedAt`; tokens issued before that are rejected (other devices signed out).
- Request bodies are filtered through a field whitelist (clients cannot set `_id`, `role`, timestamps…).
- Helmet sets security headers including a Content Security Policy.
- Downloads are checked on the server (JWT), not only hidden in the page; model paths are validated so
  nothing outside the assets folder can be requested. Note: the 3D previews still load the model files so
  the viewer can show them, and the game installer itself is hosted on GitHub Releases.
- Secrets live only in `.env`, which is git-ignored and not part of the submission ZIP.

## 10. Troubleshooting

| Problem | Fix |
|---|---|
| `Configuration error: missing MONGODB_URI` | Create `.env` from `.env.example` |
| `Could not connect to MongoDB` | Check the URI/password; on Atlas add your IP in Network Access |
| `Port 3000 is already in use` | Another server is running. Stop it, or set `PORT=3001` in `.env` and restart `npm run dev` (the Vite proxy reads `PORT` from `.env` automatically) |
| Sign in works but you are signed out after refresh | Use the Vite URL (5180) in development, not a different port, so the cookie is sent |
| `Invalid email or password` for the admin | Run `npm run seed:admin`; it uses the values in `.env` |
| `npm run install:all` fails with `EALLOWSCRIPTS` | Your global `.npmrc` has an `allow-scripts` entry; run the two `npm install` commands from step 2 instead |
| 3D models do not show | `<model-viewer>` loads from `ajax.googleapis.com`; you need an internet connection |

## 11. Credits

Content, images and 3D assets are from the JGR Studios portfolio by Jude Anandaraj.
Weapon models 04–16 are by the credited Sketchfab artists under CC BY 4.0 (credits shown on each card).
