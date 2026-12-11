/*
 * Backend API tests (Node's built-in test runner):   npm test
 *
 * Uses the MONGODB_URI cluster from .env but a SEPARATE, temporary database
 * named "JGRstudio_test", so the real JGRstudio data is never touched.
 * When the tests finish, that temporary test database is removed again,
 * so only the real database stays on the cluster.
 */
import { after, before, describe, test } from "node:test";
import mongoose from "mongoose";
import assert from "node:assert/strict";
import env, { requireEnv } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import app from "../app.js";
import User from "../models/User.js";
import Project from "../models/Project.js";
import Qualification from "../models/Qualification.js";
import Contact from "../models/Contact.js";
import Inquiry from "../models/Inquiry.js";
import Download from "../models/Download.js";
import GamePlay from "../models/GamePlay.js";
import Score from "../models/Score.js";

requireEnv(["mongoUri", "jwtSecret"]);

const TEST_DB = "JGRstudio_test";

const stamp = Date.now();
const ADMIN = { email: `test-admin-${stamp}@example.com`, password: "AdminPass123" };
const USER = { name: "Test User", email: `test-user-${stamp}@example.com`, password: "UserPass123" };
const created = { users: [], projects: [], qualifications: [], contacts: [], inquiries: [] };

let server;
let base;
let adminCookie;
let userCookie;

/** Small fetch helper that sends JSON and an optional cookie. */
async function call(method, path, { body, cookie, headers = {} } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json, setCookie: res.headers.get("set-cookie") };
}

const cookieFrom = (setCookie) => (setCookie || "").split(";")[0];

before(async () => {
  await connectDatabase(env.mongoUri, { dbName: TEST_DB });
  // Admin for the tests, created the same way seedAdmin.js does it
  const admin = new User({ name: "Test Admin", email: ADMIN.email, role: "admin" });
  await admin.setPassword(ADMIN.password);
  await admin.save();
  created.users.push(admin._id);

  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  // Download records made by the test accounts (deleted one by one by _id)
  const testDownloads = await Download.find({ user: { $in: created.users } }, "_id");
  for (const d of testDownloads) await Download.findByIdAndDelete(d._id);
  for (const id of created.inquiries) await Inquiry.findByIdAndDelete(id);
  for (const id of created.contacts) await Contact.findByIdAndDelete(id);
  for (const id of created.qualifications) await Qualification.findByIdAndDelete(id);
  for (const id of created.projects) await Project.findByIdAndDelete(id);
  for (const id of created.users) await User.findByIdAndDelete(id);
  const signedUp = await User.findOne({ email: USER.email });
  if (signedUp) await signedUp.deleteOne();
  // Remove the temporary test database itself (guarded: never the real one)
  if (mongoose.connection.db?.databaseName === TEST_DB) await mongoose.connection.db.dropDatabase();
  server?.close();
  await disconnectDatabase();
});

describe("health", () => {
  test("API reports the database as connected", async () => {
    const r = await call("GET", "/api/health");
    assert.equal(r.status, 200);
    assert.equal(r.json.database, "connected");
  });
});

describe("authentication", () => {
  test("sign up rejects invalid input with field errors", async () => {
    const r = await call("POST", "/auth/signup", {
      body: { name: "", email: "not-an-email", password: "short", confirmPassword: "x" },
    });
    assert.equal(r.status, 400);
    assert.ok(r.json.errors.name && r.json.errors.email && r.json.errors.password);
  });

  test("sign up creates a regular user even if role=admin is sent", async () => {
    const r = await call("POST", "/auth/signup", { body: { ...USER, confirmPassword: USER.password, role: "admin" } });
    assert.equal(r.status, 201);
    assert.equal(r.json.data.role, "user");
    const stored = await User.findOne({ email: USER.email }).select("+passwordHash");
    assert.ok(stored.passwordHash.startsWith("$2"), "password is stored as a bcrypt hash");
    assert.notEqual(stored.passwordHash, USER.password);
  });

  test("duplicate email is rejected with 409 'Email already exists' on the email field", async () => {
    const r = await call("POST", "/auth/signup", { body: { ...USER, email: USER.email.toUpperCase() } });
    assert.equal(r.status, 409);
    assert.equal(r.json.message, "Email already exists");
    assert.equal(r.json.errors.email, "Email already exists");
  });

  test("POST /auth/check-email reports taken and free emails", async () => {
    const taken = await call("POST", "/auth/check-email", { body: { email: ` ${USER.email.toUpperCase()} ` } });
    assert.deepEqual(taken.json.data, { available: false, message: "Email already exists" });
    const free = await call("POST", "/auth/check-email", { body: { email: `free-${stamp}@example.com` } });
    assert.equal(free.json.data.available, true);
    const bad = await call("POST", "/auth/check-email", { body: { email: "nope" } });
    assert.equal(bad.status, 400);
  });

  test("wrong password is rejected with a generic 401", async () => {
    const r = await call("POST", "/auth/signin", { body: { email: USER.email, password: "WrongPass999" } });
    assert.equal(r.status, 401);
    assert.equal(r.json.message, "Email and password do not match");
  });

  test("unknown email gets the same generic 401", async () => {
    const r = await call("POST", "/auth/signin", { body: { email: "nobody@example.com", password: "Whatever123" } });
    assert.equal(r.status, 401);
    assert.equal(r.json.message, "Email and password do not match");
  });

  test("POST /auth/signin sets an HttpOnly JWT cookie (user)", async () => {
    const r = await call("POST", "/auth/signin", { body: { email: USER.email, password: USER.password } });
    assert.equal(r.status, 200);
    assert.match(r.setCookie, /jgr_token=/);
    assert.match(r.setCookie, /HttpOnly/i);
    assert.equal(r.json.data.user.role, "user");
    userCookie = cookieFrom(r.setCookie);
  });

  test("POST /auth/signin works for the admin", async () => {
    const r = await call("POST", "/auth/signin", { body: ADMIN });
    assert.equal(r.status, 200);
    assert.equal(r.json.data.user.role, "admin");
    adminCookie = cookieFrom(r.setCookie);
  });

  test("GET /auth/me restores the session from the cookie", async () => {
    const r = await call("GET", "/auth/me", { cookie: userCookie });
    assert.equal(r.status, 200);
    assert.equal(r.json.data.email, USER.email);
  });

  test("Bearer token header also works (for Postman)", async () => {
    const signin = await call("POST", "/auth/signin", { body: ADMIN });
    const r = await call("GET", "/auth/me", { headers: { Authorization: `Bearer ${signin.json.data.token}` } });
    assert.equal(r.status, 200);
    assert.equal(r.json.data.role, "admin");
  });

  test("invalid JWT is rejected with 401", async () => {
    const r = await call("GET", "/auth/me", { cookie: "jgr_token=not.a.valid.token" });
    assert.equal(r.status, 401);
  });

  test("GET /auth/signout clears the cookie", async () => {
    const r = await call("GET", "/auth/signout", { cookie: userCookie });
    assert.equal(r.status, 200);
    assert.match(r.setCookie, /jgr_token=;/);
  });
});

describe("authorization", () => {
  test("no token -> 401 on an admin route", async () => {
    const r = await call("POST", "/api/projects", { body: { title: "x", description: "y" } });
    assert.equal(r.status, 401);
  });

  test("regular user -> 403 on create / update / delete", async () => {
    const id = "000000000000000000000000";
    const createRes = await call("POST", "/api/projects", { cookie: userCookie, body: { title: "x", description: "y" } });
    const updateRes = await call("PUT", `/api/qualifications/${id}`, { cookie: userCookie, body: { program: "x" } });
    const deleteRes = await call("DELETE", `/api/contacts/${id}`, { cookie: userCookie });
    assert.equal(createRes.status, 403);
    assert.equal(updateRes.status, 403);
    assert.equal(deleteRes.status, 403);
  });

  test("regular user cannot read private inquiries or admin stats", async () => {
    assert.equal((await call("GET", "/api/inquiries", { cookie: userCookie })).status, 403);
    assert.equal((await call("GET", "/api/admin/stats", { cookie: userCookie })).status, 403);
    assert.equal((await call("GET", "/api/inquiries")).status, 401);
  });

  test("there is no bulk delete route", async () => {
    const r = await call("DELETE", "/api/projects", { cookie: adminCookie });
    assert.equal(r.status, 404);
  });
});

describe("projects CRUD", () => {
  let id;

  test("admin creates a project (slug generated from title)", async () => {
    const r = await call("POST", "/api/projects", {
      cookie: adminCookie,
      body: { title: `Test World ${stamp}`, description: "A test project", tools: "Unity, Blender", status: "upcoming" },
    });
    assert.equal(r.status, 201);
    assert.equal(r.json.data.slug, `test-world-${stamp}`);
    assert.deepEqual(r.json.data.tools, ["Unity", "Blender"]);
    id = r.json.data._id;
    created.projects.push(id);
  });

  test("missing required fields -> 400 with field errors", async () => {
    const r = await call("POST", "/api/projects", { cookie: adminCookie, body: { category: "x" } });
    assert.equal(r.status, 400);
    assert.ok(r.json.errors.title && r.json.errors.description);
  });

  test("invalid status value -> 400", async () => {
    const r = await call("PUT", `/api/projects/${id}`, { cookie: adminCookie, body: { status: "finished" } });
    assert.equal(r.status, 400);
  });

  test("anyone can read the list and one project", async () => {
    const list = await call("GET", "/api/projects");
    assert.equal(list.status, 200);
    assert.ok(list.json.data.some((p) => p._id === id));
    const one = await call("GET", `/api/projects/${id}`);
    assert.equal(one.json.data.title, `Test World ${stamp}`);
  });

  test("admin updates a project and it persists in MongoDB", async () => {
    const r = await call("PUT", `/api/projects/${id}`, { cookie: adminCookie, body: { progress: 40 } });
    assert.equal(r.status, 200);
    const stored = await Project.findById(id);
    assert.equal(stored.progress, 40);
  });

  test("malformed id -> 400, unknown id -> 404", async () => {
    assert.equal((await call("GET", "/api/projects/not-an-id")).status, 400);
    assert.equal((await call("GET", "/api/projects/000000000000000000000000")).status, 404);
  });

  test("admin deletes a project", async () => {
    const r = await call("DELETE", `/api/projects/${id}`, { cookie: adminCookie });
    assert.equal(r.status, 200);
    assert.equal(await Project.findById(id), null);
  });
});

describe("qualifications CRUD", () => {
  let id;

  test("create / read / update / delete", async () => {
    const createRes = await call("POST", "/api/qualifications", {
      cookie: adminCookie,
      body: { institution: "Test College", program: `Test Program ${stamp}`, courses: "Course A\nCourse B" },
    });
    assert.equal(createRes.status, 201);
    assert.deepEqual(createRes.json.data.courses, ["Course A", "Course B"]);
    id = createRes.json.data._id;
    created.qualifications.push(id);

    const readRes = await call("GET", `/api/qualifications/${id}`);
    assert.equal(readRes.json.data.institution, "Test College");

    const updateRes = await call("PUT", `/api/qualifications/${id}`, { cookie: adminCookie, body: { status: "Completed" } });
    assert.equal(updateRes.json.data.status, "Completed");

    const deleteRes = await call("DELETE", `/api/qualifications/${id}`, { cookie: adminCookie });
    assert.equal(deleteRes.status, 200);
  });

  test("missing institution and program -> 400", async () => {
    const r = await call("POST", "/api/qualifications", { cookie: adminCookie, body: { location: "x" } });
    assert.equal(r.status, 400);
    assert.ok(r.json.errors.institution && r.json.errors.program);
  });
});

describe("contacts CRUD (public channels)", () => {
  test("create / read / update / delete", async () => {
    const createRes = await call("POST", "/api/contacts", {
      cookie: adminCookie,
      body: { label: `Test ${stamp}`, type: "website", value: "example.com", url: "https://example.com" },
    });
    assert.equal(createRes.status, 201);
    const id = createRes.json.data._id;
    created.contacts.push(id);

    const list = await call("GET", "/api/contacts");
    assert.ok(list.json.data.some((c) => c._id === id), "public can read contact channels");

    const updateRes = await call("PUT", `/api/contacts/${id}`, { cookie: adminCookie, body: { value: "example.org" } });
    assert.equal(updateRes.json.data.value, "example.org");

    const deleteRes = await call("DELETE", `/api/contacts/${id}`, { cookie: adminCookie });
    assert.equal(deleteRes.status, 200);
  });

  test("invalid type -> 400", async () => {
    const r = await call("POST", "/api/contacts", { cookie: adminCookie, body: { label: "x", type: "fax", value: "1" } });
    assert.equal(r.status, 400);
  });
});

describe("inquiries (contact form)", () => {
  let id;

  test("visitor submits the contact form without signing in", async () => {
    const r = await call("POST", "/api/inquiries", {
      body: {
        firstName: "Test",
        lastName: "Visitor",
        emailAddress: `visitor-${stamp}@example.com`,
        message: "Hello from the automated test suite.",
        status: "replied",
      },
    });
    assert.equal(r.status, 201);
    id = r.json.data._id;
    created.inquiries.push(id);
    const stored = await Inquiry.findById(id);
    assert.equal(stored.status, "new", "visitors cannot set the status");
  });

  test("invalid email and short message -> 400", async () => {
    const r = await call("POST", "/api/inquiries", {
      body: { firstName: "A", lastName: "B", emailAddress: "bad", message: "hi" },
    });
    assert.equal(r.status, 400);
    assert.ok(r.json.errors.emailAddress && r.json.errors.message);
  });

  test("admin reads, updates and deletes an inquiry", async () => {
    const list = await call("GET", "/api/inquiries", { cookie: adminCookie });
    assert.ok(list.json.data.some((i) => i._id === id));
    const updateRes = await call("PUT", `/api/inquiries/${id}`, { cookie: adminCookie, body: { status: "read" } });
    assert.equal(updateRes.json.data.status, "read");
    const deleteRes = await call("DELETE", `/api/inquiries/${id}`, { cookie: adminCookie });
    assert.equal(deleteRes.status, 200);
  });

  test("admin stats come from the database", async () => {
    const r = await call("GET", "/api/admin/stats", { cookie: adminCookie });
    assert.equal(r.status, 200);
    assert.equal(r.json.data.projects, await Project.countDocuments());
  });
});

describe("member-only downloads", () => {
  let gameId;
  const INSTALLER = "https://example.com/test-installer.exe";

  before(async () => {
    const r = await call("POST", "/api/projects", {
      cookie: adminCookie,
      body: { title: `Download Test ${stamp}`, category: "Test", description: "Has a download", status: "playable", downloadUrl: INSTALLER },
    });
    gameId = r.json.data._id;
    created.projects.push(gameId);
  });

  // Raw request that does not follow redirects or parse JSON
  const raw = (path, cookie) => fetch(base + path, { redirect: "manual", headers: cookie ? { Cookie: cookie } : {} });

  test("guests and users never receive the installer URL, only hasDownload", async () => {
    for (const cookie of [undefined, userCookie]) {
      const r = await call("GET", `/api/projects/${gameId}`, { cookie });
      assert.equal(r.json.data.hasDownload, true);
      assert.equal(r.json.data.downloadUrl, undefined);
      const list = await call("GET", "/api/projects", { cookie });
      assert.ok(list.json.data.every((p) => p.downloadUrl === undefined));
    }
  });

  test("the admin still sees the installer URL (to edit it)", async () => {
    const r = await call("GET", `/api/projects/${gameId}`, { cookie: adminCookie });
    assert.equal(r.json.data.downloadUrl, INSTALLER);
  });

  test("guest download of the game or a 3D model -> 401", async () => {
    assert.equal((await raw(`/api/downloads/game/${gameId}`)).status, 401);
    assert.equal((await raw("/api/downloads/model?file=AXE.glb&name=Axe")).status, 401);
  });

  test("signed-in user downloads the game (302 to installer) and a 3D model (file)", async () => {
    const game = await raw(`/api/downloads/game/${gameId}`, userCookie);
    assert.equal(game.status, 302);
    assert.equal(game.headers.get("location"), INSTALLER);

    const model = await raw("/api/downloads/model?file=AXE.glb&name=Axe", userCookie);
    assert.equal(model.status, 200);
    assert.match(model.headers.get("content-disposition") || "", /attachment; filename="?AXE\.glb"?/);
    assert.ok((await model.arrayBuffer()).byteLength > 1000);
  });

  test("model downloads only allow .glb files inside the assets folder", async () => {
    for (const file of ["../../.env", "..%2F..%2F.env", "AXE.exe", "/etc/passwd"]) {
      const r = await raw(`/api/downloads/model?file=${encodeURIComponent(file)}`, userCookie);
      assert.equal(r.status, 400, file);
    }
    assert.equal((await raw("/api/downloads/model?file=missing.glb", userCookie)).status, 404);
  });

  test("admin download insights record who downloaded what; users get 403", async () => {
    assert.equal((await call("GET", "/api/admin/downloads", { cookie: userCookie })).status, 403);
    const r = await call("GET", "/api/admin/downloads", { cookie: adminCookie });
    assert.equal(r.status, 200);
    const mine = r.json.data.recent.filter((d) => d.userEmail === USER.email);
    assert.deepEqual(mine.map((d) => d.kind).sort(), ["game", "model"]);
    assert.ok(r.json.data.counts[`game:${gameId}`] >= 1);
    assert.equal(r.json.data.total, await Download.countDocuments());
  });
});

describe("profile (name, email, password)", () => {
  const PROFILE = { name: "Profile Tester", email: `test-profile-${stamp}@example.com`, password: "Profile123" };
  let cookie;
  let oldCookie;

  before(async () => {
    await call("POST", "/auth/signup", { body: { ...PROFILE, confirmPassword: PROFILE.password } });
    const u = await User.findOne({ email: PROFILE.email });
    created.users.push(u._id);
    const r = await call("POST", "/auth/signin", { body: { email: PROFILE.email, password: PROFILE.password } });
    cookie = cookieFrom(r.setCookie);
  });

  test("guest cannot change a profile -> 401", async () => {
    assert.equal((await call("PUT", "/auth/me", { body: { name: "Nope" } })).status, 401);
    assert.equal((await call("PUT", "/auth/me/password", { body: {} })).status, 401);
  });

  test("user changes their name (no password needed)", async () => {
    const r = await call("PUT", "/auth/me", { cookie, body: { name: "  Renamed Tester " } });
    assert.equal(r.status, 200);
    assert.equal(r.json.data.name, "Renamed Tester");
    assert.equal((await User.findOne({ email: PROFILE.email })).name, "Renamed Tester");
  });

  test("role cannot be changed through the profile", async () => {
    const r = await call("PUT", "/auth/me", { cookie, body: { name: "Renamed Tester", role: "admin" } });
    assert.equal(r.json.data.role, "user");
  });

  test("changing email needs the correct current password", async () => {
    const newEmail = `test-profile-new-${stamp}@example.com`;
    const missing = await call("PUT", "/auth/me", { cookie, body: { email: newEmail } });
    assert.equal(missing.status, 400);
    assert.ok(missing.json.errors.currentPassword);
    const wrong = await call("PUT", "/auth/me", { cookie, body: { email: newEmail, currentPassword: "Wrong999" } });
    assert.equal(wrong.json.errors.currentPassword, "Current password is incorrect");
    const taken = await call("PUT", "/auth/me", { cookie, body: { email: USER.email, currentPassword: PROFILE.password } });
    assert.equal(taken.status, 409);
    assert.equal(taken.json.errors.email, "Email already exists");
    const ok = await call("PUT", "/auth/me", { cookie, body: { email: newEmail, currentPassword: PROFILE.password } });
    assert.equal(ok.status, 200);
    assert.equal(ok.json.data.email, newEmail);
    PROFILE.email = newEmail;
  });

  test("password change: validates, keeps this session, signs out older sessions", async () => {
    const wrong = await call("PUT", "/auth/me/password", {
      cookie,
      body: { currentPassword: "Wrong999", newPassword: "Brand-New-456", confirmPassword: "Brand-New-456" },
    });
    assert.equal(wrong.json.errors.currentPassword, "Current password is incorrect");
    const same = await call("PUT", "/auth/me/password", {
      cookie,
      body: { currentPassword: PROFILE.password, newPassword: PROFILE.password, confirmPassword: PROFILE.password },
    });
    assert.equal(same.status, 400);

    oldCookie = cookie;
    await new Promise((r) => setTimeout(r, 2100)); // so the old token is clearly older than the change
    const r = await call("PUT", "/auth/me/password", {
      cookie,
      body: { currentPassword: PROFILE.password, newPassword: "Brand-New-456", confirmPassword: "Brand-New-456" },
    });
    assert.equal(r.status, 200);
    cookie = cookieFrom(r.setCookie);
    assert.equal((await call("GET", "/auth/me", { cookie })).status, 200, "this session stays signed in");
    assert.equal((await call("GET", "/auth/me", { cookie: oldCookie })).status, 401, "older session is signed out");

    const oldPw = await call("POST", "/auth/signin", { body: { email: PROFILE.email, password: PROFILE.password } });
    assert.equal(oldPw.status, 401);
    const newPw = await call("POST", "/auth/signin", { body: { email: PROFILE.email, password: "Brand-New-456" } });
    assert.equal(newPw.status, 200);
  });

  test("GET /api/downloads/mine lists only my own downloads", async () => {
    assert.equal((await call("GET", "/api/downloads/mine")).status, 401);
    const r = await call("GET", "/api/downloads/mine", { cookie });
    assert.equal(r.status, 200);
    assert.deepEqual(r.json.data, []);
  });
});

describe("browser game plays (Play Online)", () => {
  const GUEST = "guest-visitor-0001";
  const MEMBER = "member-visitor-0002";
  // The game page sends text/plain (no CORS preflight)
  const plain = (body) => ({ body: JSON.stringify(body), headers: { "Content-Type": "text/plain" } });
  let guestPlay;

  test("unknown game or a bad visitor id -> 400", async () => {
    assert.equal((await call("POST", "/api/plays", plain({ game: "nope", visitorId: GUEST }))).status, 400);
    assert.equal((await call("POST", "/api/plays", plain({ game: "hush", visitorId: "x" }))).status, 400);
  });

  test("a guest play is counted without an account and checks in", async () => {
    const r = await call("POST", "/api/plays", plain({ game: "hush", visitorId: GUEST }));
    assert.equal(r.status, 201);
    guestPlay = r.json.data.id;
    const ping = await call("POST", `/api/plays/${guestPlay}/ping`, plain({ visitorId: GUEST }));
    assert.equal(ping.status, 200);
    assert.equal((await call("POST", `/api/plays/${guestPlay}/ping`, plain({ visitorId: MEMBER }))).status, 404, "other visitor");
    assert.equal((await call("POST", "/api/plays/not-an-id/ping", plain({ visitorId: GUEST }))).status, 400);
  });

  test("a signed-in member's play is linked to their account (JSON body works too)", async () => {
    const r = await call("POST", "/api/plays", { body: { game: "hush", visitorId: MEMBER }, cookie: userCookie });
    assert.equal(r.status, 201);
    const play = await GamePlay.findById(r.json.data.id).lean();
    assert.equal(play.userName, USER.name);
  });

  test("a session that went quiet is over -> 410", async () => {
    const r = await call("POST", "/api/plays", plain({ game: "hush", visitorId: GUEST }));
    const old = new Date(Date.now() - 10 * 60 * 1000);
    await GamePlay.findByIdAndUpdate(r.json.data.id, { startedAt: old, lastSeen: old });
    assert.equal((await call("POST", `/api/plays/${r.json.data.id}/ping`, plain({ visitorId: GUEST }))).status, 410);
  });

  test("admin sees plays, players and who is playing now; others cannot", async () => {
    assert.equal((await call("GET", "/api/admin/plays")).status, 401);
    assert.equal((await call("GET", "/api/admin/plays", { cookie: userCookie })).status, 403);
    const r = await call("GET", "/api/admin/plays?tz=America/Toronto", { cookie: adminCookie });
    assert.equal(r.status, 200);
    const hush = r.json.data.games.find((g) => g.slug === "hush");
    assert.equal(hush.total, 3);
    assert.equal(hush.players, 2);
    assert.equal(hush.members, 1);
    assert.equal(hush.playingNow, 2, "the quiet session is not live");
    assert.ok(hush.recent.some((p) => p.player === USER.name && p.member));
    assert.ok(hush.recent.some((p) => p.player === "Guest" && !p.member));

    const stats = await call("GET", "/api/admin/stats", { cookie: adminCookie });
    assert.equal(stats.json.data.plays, 3);
    assert.equal(stats.json.data.playingNow, 2);
  });
});

describe("leaderboards", () => {
  const submit = (body, cookie) => call("POST", "/api/scores", { body, cookie });
  // Each member may send to the same board once every 2 seconds; the tests step around that
  const rewind = () => Score.updateMany({}, { lastSubmit: new Date(Date.now() - 60000) });

  test("a guest cannot save a score", async () => {
    assert.equal((await submit({ board: "hush", value: 500 })).status, 401);
  });

  test("a member saves a score, and only a better one replaces it", async () => {
    let r = await submit({ board: "hush", value: 500, detail: "Depth 3" }, userCookie);
    assert.equal(r.status, 201);
    assert.deepEqual([r.json.data.best, r.json.data.rank, r.json.data.improved], [500, 1, true]);

    r = await submit({ board: "hush", value: 300 }, userCookie);
    assert.equal(r.status, 429, "too soon after the last one");

    await rewind();
    r = await submit({ board: "hush", value: 300, detail: "Depth 2" }, userCookie);
    assert.equal(r.status, 200);
    assert.deepEqual([r.json.data.best, r.json.data.improved], [500, false]);

    await rewind();
    r = await submit({ board: "hush", value: 900, detail: "Depth 5" }, userCookie);
    assert.deepEqual([r.json.data.best, r.json.data.previous, r.json.data.improved], [900, 500, true]);
  });

  test("the board ranks members and shows only a first name and initial", async () => {
    const r1 = await submit({ board: "hush", value: 700 }, adminCookie);
    assert.equal(r1.json.data.rank, 2);
    const r = await call("GET", "/api/scores/hush", { cookie: userCookie });
    assert.equal(r.status, 200);
    assert.equal(r.json.data.count, 2);
    const [first, second] = r.json.data.entries;
    assert.deepEqual([first.name, first.value, first.detail, first.you], ["Test U.", 900, "Depth 5", true]);
    assert.deepEqual([second.name, second.value, second.you], ["Test A.", 700, false]);
    assert.equal(r.json.data.me.rank, 1);
    assert.ok(!JSON.stringify(r.json).includes("@"), "no email addresses on a public board");
    const guest = await call("GET", "/api/scores/hush");
    assert.equal(guest.json.data.me, null);
  });

  test("time boards rank the lowest time first, kept to a tenth", async () => {
    await submit({ board: "twinlight-meadow", value: 40.26 }, userCookie);
    const a = await submit({ board: "twinlight-meadow", value: 35 }, adminCookie);
    assert.equal(a.json.data.rank, 1);
    const r = await call("GET", "/api/scores/twinlight-meadow");
    assert.deepEqual(r.json.data.entries.map((e) => e.value), [35, 40.3]);
  });

  test("total boards add every match together", async () => {
    await submit({ board: "ironyard-kills", value: 10 }, userCookie);
    await rewind();
    const r = await submit({ board: "ironyard-kills", value: 5 }, userCookie);
    assert.deepEqual([r.json.data.best, r.json.data.previous], [15, 10]);
  });

  test("impossible scores, unknown boards and bad values are refused", async () => {
    await rewind();
    assert.equal((await submit({ board: "hush", value: 0 }, userCookie)).status, 400);
    assert.equal((await submit({ board: "twinlight-starfall", value: 3 }, userCookie)).status, 400);
    assert.equal((await submit({ board: "ironyard-kills", value: 500 }, userCookie)).status, 400);
    assert.equal((await submit({ board: "ironyard-wins", value: 2 }, userCookie)).status, 400);
    assert.equal((await submit({ board: "hush", value: "999" }, userCookie)).status, 400);
    assert.equal((await submit({ board: "chess", value: 5 }, userCookie)).status, 404);
    assert.equal((await call("GET", "/api/scores/chess")).status, 404);
  });

  test("a game page can send text/plain (no preflight)", async () => {
    await rewind();
    const r = await call("POST", "/api/scores", {
      body: JSON.stringify({ board: "heatsink", value: 4200, detail: "Wave 6" }),
      cookie: userCookie,
      headers: { "Content-Type": "text/plain" },
    });
    assert.equal(r.status, 201);
  });

  test("the overview lists every board with its top three, and members see their own places", async () => {
    const all = await call("GET", "/api/scores");
    assert.equal(all.json.data.boards.length, 9);
    const hush = all.json.data.boards.find((b) => b.id === "hush");
    assert.deepEqual([hush.gameName, hush.count, hush.top.length], ["Hush", 2, 2]);

    assert.equal((await call("GET", "/api/scores/me")).status, 401);
    const mine = await call("GET", "/api/scores/me", { cookie: userCookie });
    const ids = mine.json.data.boards.map((b) => b.id);
    assert.deepEqual(ids, ["hush", "heatsink", "twinlight-meadow", "ironyard-kills"]);
    assert.equal(mine.json.data.boards.find((b) => b.id === "twinlight-meadow").rank, 2);
  });

  test("the overview adds up players and runs, and lists the latest records", async () => {
    const { stats, recent } = (await call("GET", "/api/scores")).json.data;
    assert.equal(stats.players, 2);
    assert.equal(stats.boards, 9);
    assert.ok(stats.runs >= 8, "every run counts, not only the best");
    assert.ok(recent.length > 0 && recent.length <= 8);
    const times = recent.map((e) => new Date(e.achievedAt).getTime());
    assert.deepEqual(times, [...times].sort((x, y) => y - x), "newest first");
    assert.ok(recent.every((e) => e.board && e.name && !String(e.name).includes("@")));
  });

  test("a best-run board can show only recent records; a total board ignores the period", async () => {
    // The admin's Hush best was set long ago
    const admin = await User.findOne({ role: "admin" });
    await Score.updateOne({ board: "hush", user: admin._id }, { achievedAt: new Date(Date.now() - 40 * 24 * 3600 * 1000) });

    const all = (await call("GET", "/api/scores/hush")).json.data;
    assert.deepEqual([all.period, all.count, all.total], ["all", 2, 2]);
    assert.ok(all.runs >= 4);

    const week = (await call("GET", "/api/scores/hush?period=week", { cookie: adminCookie })).json.data;
    assert.deepEqual([week.period, week.count, week.total], ["week", 1, 2]);
    assert.deepEqual(week.entries.map((e) => e.value), [900]);
    assert.equal(week.me, null, "the old record is not in this week");

    const kills = (await call("GET", "/api/scores/ironyard-kills?period=week")).json.data;
    assert.equal(kills.period, "all");
    assert.equal((await call("GET", "/api/scores/hush?period=decade")).json.data.period, "all");
  });

  test("only an admin can remove an entry", async () => {
    const board = await call("GET", "/api/scores/heatsink");
    const id = board.json.data.entries[0].id;
    assert.equal((await call("DELETE", `/api/scores/entry/${id}`, { cookie: userCookie })).status, 403);
    assert.equal((await call("DELETE", `/api/scores/entry/${id}`, { cookie: adminCookie })).status, 200);
    assert.equal((await call("GET", "/api/scores/heatsink")).json.data.count, 0);
    assert.equal((await call("DELETE", "/api/scores/entry/nope", { cookie: adminCookie })).status, 400);
  });
});

describe("error handling", () => {
  test("malformed JSON body -> 400", async () => {
    const r = await call("POST", "/auth/signin", { body: "{bad json" });
    assert.equal(r.status, 400);
  });

  test("unknown API route -> 404 JSON", async () => {
    const r = await call("GET", "/api/does-not-exist");
    assert.equal(r.status, 404);
    assert.equal(r.json.success, false);
  });
});
