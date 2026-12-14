const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-with-at-least-32-characters";
process.env.NODE_ENV = "production";
process.env.CORS_ORIGIN =
  "https://careerguideai-git-main-mohd22scse1410051-3676s-projects.vercel.app/, https://custom.careerguide.example";
process.env.FRONTEND_URL = "https://careerguideai.vercel.app";
process.env.CORS_ALLOW_VERCEL_PREVIEWS = "true";
process.env.VERCEL_PROJECT_NAME = "careerguideai";
process.env.VERCEL_TEAM_SLUG = "mohd22scse1410051-3676s-projects";

const app = require("../app");
const User = require("../src/models/User");
const { createCorsOriginChecker } = require("../src/config/cors");

const startTestServer = () =>
  new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });

const stopTestServer = (server) =>
  new Promise((resolve) => server.close(resolve));

test("CORS policy allows configured Vercel/custom/preview origins and blocks localhost in production", () => {
  const prodChecker = createCorsOriginChecker(
    {
      NODE_ENV: "production",
      CORS_ORIGIN:
        "https://careerguideai-git-main-mohd22scse1410051-3676s-projects.vercel.app/",
      FRONTEND_URL: "https://app.careerpilot.example",
      CORS_ALLOW_VERCEL_PREVIEWS: "true",
      VERCEL_PROJECT_NAME: "careerguideai",
      VERCEL_TEAM_SLUG: "mohd22scse1410051-3676s-projects",
    },
    { logWarnings: false }
  );

  assert.equal(
    prodChecker.isOriginAllowed(
      "https://careerguideai-git-main-mohd22scse1410051-3676s-projects.vercel.app"
    ),
    true
  );
  assert.equal(prodChecker.isOriginAllowed("https://app.careerpilot.example"), true);
  assert.equal(
    prodChecker.isOriginAllowed(
      "https://careerguideai-git-feat-fix-mohd22scse1410051-3676s-projects.vercel.app"
    ),
    true
  );
  assert.equal(prodChecker.isOriginAllowed("http://localhost:5173"), false);
  assert.equal(prodChecker.isOriginAllowed("https://evil-site.vercel.app"), false);
  assert.equal(prodChecker.isOriginAllowed("*"), false);

  const devChecker = createCorsOriginChecker(
    { NODE_ENV: "development" },
    { logWarnings: false }
  );
  assert.equal(devChecker.isOriginAllowed("http://localhost:5173"), true);
  assert.equal(devChecker.isOriginAllowed("http://127.0.0.1:5173"), true);
});

test("HTTP endpoints: CORS preflight, origin rejection, health check, login, JWT auth, and 404 handling", async (t) => {
  const { server, baseUrl } = await startTestServer();
  const originalFindOne = User.findOne;
  const originalFindById = User.findById;

  t.after(async () => {
    User.findOne = originalFindOne;
    User.findById = originalFindById;
    await stopTestServer(server);
  });

  const vercelOrigin =
    "https://careerguideai-git-main-mohd22scse1410051-3676s-projects.vercel.app";

  await t.test("1. OPTIONS preflight for allowed Vercel origin returns 204 and expected headers", async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: "OPTIONS",
      headers: {
        Origin: vercelOrigin,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "Content-Type, Authorization",
      },
    });

    assert.equal(res.status, 204);
    assert.equal(res.headers.get("access-control-allow-origin"), vercelOrigin);
    assert.match(res.headers.get("access-control-allow-methods") || "", /POST/);
    assert.match(res.headers.get("access-control-allow-methods") || "", /OPTIONS/);
    assert.match(res.headers.get("access-control-allow-headers") || "", /Content-Type/i);
    assert.match(res.headers.get("access-control-allow-headers") || "", /Authorization/i);
    assert.equal(res.headers.get("access-control-allow-credentials"), null);
  });

  await t.test("2. Unapproved origin is rejected with 403 and no Access-Control-Allow-Origin header", async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: "OPTIONS",
      headers: {
        Origin: "https://unauthorized-origin.vercel.app",
        "Access-Control-Request-Method": "POST",
      },
    });

    assert.equal(res.status, 403);
    assert.equal(res.headers.get("access-control-allow-origin"), null);
  });

  await t.test("3. Health endpoint returns 503 when MongoDB is disconnected and 200 when connected", async () => {
    assert.notEqual(mongoose.connection.readyState, 1);
    const res = await fetch(`${baseUrl}/api/health`);
    const body = await res.json();

    assert.equal(res.status, 503);
    assert.equal(body.success, false);
    assert.equal(body.database, "disconnected");

    const originalDescriptor = Object.getOwnPropertyDescriptor(mongoose.connection, "readyState");
    Object.defineProperty(mongoose.connection, "readyState", {
      configurable: true,
      get: () => 1,
    });
    try {
      const okRes = await fetch(`${baseUrl}/api/health`);
      const okBody = await okRes.json();
      assert.equal(okRes.status, 200);
      assert.equal(okBody.success, true);
      assert.equal(okBody.database, "connected");
    } finally {
      if (originalDescriptor) {
        Object.defineProperty(mongoose.connection, "readyState", originalDescriptor);
      } else {
        delete mongoose.connection.readyState;
      }
    }
  });

  await t.test("4. Valid login returns 200, JWT token, and CORS header for Vercel origin", async () => {
    const passwordHash = await bcrypt.hash("password123", 10);
    const fakeUser = {
      _id: "507f1f77bcf86cd799439011",
      name: "Test User",
      email: "user@example.com",
      password: passwordHash,
      skills: [],
      preferences: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    User.findOne = async ({ email }) => (email === fakeUser.email ? fakeUser : null);

    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: {
        Origin: vercelOrigin,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: "user@example.com", password: "password123" }),
    });

    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("access-control-allow-origin"), vercelOrigin);
    assert.equal(body.success, true);
    assert.ok(body.token);
    assert.equal(body.user.password, undefined);

    const decoded = jwt.verify(body.token, process.env.JWT_SECRET);
    assert.equal(decoded.userId, fakeUser._id);
  });

  await t.test("5. Invalid credentials return 401 with safe error message", async () => {
    const passwordHash = await bcrypt.hash("password123", 10);
    User.findOne = async () => ({
      _id: "507f1f77bcf86cd799439011",
      email: "user@example.com",
      password: passwordHash,
    });

    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: {
        Origin: vercelOrigin,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: "user@example.com", password: "wrongpassword" }),
    });

    const body = await res.json();
    assert.equal(res.status, 401);
    assert.equal(body.success, false);
    assert.equal(body.message, "Invalid email or password");
  });

  await t.test("6. Protected route rejects missing/invalid JWT and accepts valid JWT", async () => {
    const missingTokenRes = await fetch(`${baseUrl}/api/auth/profile`, {
      headers: { Origin: vercelOrigin },
    });
    assert.equal(missingTokenRes.status, 401);

    const invalidTokenRes = await fetch(`${baseUrl}/api/auth/profile`, {
      headers: {
        Origin: vercelOrigin,
        Authorization: "Bearer invalid.jwt.token",
      },
    });
    assert.equal(invalidTokenRes.status, 401);

    const validToken = jwt.sign(
      { userId: "507f1f77bcf86cd799439011" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    User.findById = async () => ({
      _id: "507f1f77bcf86cd799439011",
      name: "Test User",
      email: "user@example.com",
      skills: [],
      preferences: {},
    });

    const validRes = await fetch(`${baseUrl}/api/auth/profile`, {
      headers: {
        Origin: vercelOrigin,
        Authorization: `Bearer ${validToken}`,
      },
    });
    const validBody = await validRes.json();
    assert.equal(validRes.status, 200);
    assert.equal(validBody.success, true);
    assert.equal(validBody.user.email, "user@example.com");
  });

  await t.test("7. Registration endpoint returns 201 for valid user with allowed origin", async () => {
    const originalCreate = User.create;
    User.findOne = async () => null;
    User.create = async ({ name, email }) => ({
      _id: "507f1f77bcf86cd799439012",
      name,
      email,
      skills: [],
      preferences: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    try {
      const res = await fetch(`${baseUrl}/api/auth/register`, {
        method: "POST",
        headers: {
          Origin: vercelOrigin,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "New User",
          email: "newuser@example.com",
          password: "password123",
        }),
      });
      const body = await res.json();
      assert.equal(res.status, 201);
      assert.equal(res.headers.get("access-control-allow-origin"), vercelOrigin);
      assert.equal(body.success, true);
      assert.equal(body.user.email, "newuser@example.com");
      assert.equal(body.user.password, undefined);
    } finally {
      User.create = originalCreate;
    }
  });

  await t.test("8. Unknown /api route returns JSON 404 and malformed JSON returns 400", async () => {
    const notFoundRes = await fetch(`${baseUrl}/api/non-existent`, {
      headers: { Origin: vercelOrigin },
    });
    const notFoundBody = await notFoundRes.json();
    assert.equal(notFoundRes.status, 404);
    assert.equal(notFoundBody.success, false);

    const badJsonRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: {
        Origin: vercelOrigin,
        "Content-Type": "application/json",
      },
      body: "{bad-json",
    });
    const badJsonBody = await badJsonRes.json();
    assert.equal(badJsonRes.status, 400);
    assert.equal(badJsonBody.success, false);
  });
});
