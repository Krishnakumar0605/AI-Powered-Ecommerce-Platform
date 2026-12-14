const test = require("node:test");
const assert = require("node:assert/strict");
const { createRateLimiter } = require("../server/middleware/rateLimit");

test("limits assistant requests per authenticated user and resets after the window", () => {
  let time = 1000;
  const middleware = createRateLimiter({ limit: 2, windowMs: 1000, now: () => time });
  const makeResponse = () => ({
    statusCode: 200, headers: {},
    set(name, value) { this.headers[name] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  });
  const req = { user: { sub: 42 }, ip: "127.0.0.1" };
  let passed = 0;
  middleware(req, makeResponse(), () => passed++);
  middleware(req, makeResponse(), () => passed++);
  const limited = makeResponse();
  middleware(req, limited, () => passed++);
  assert.equal(passed, 2);
  assert.equal(limited.statusCode, 429);
  assert.equal(limited.headers["Retry-After"], "1");
  time += 1000;
  middleware(req, makeResponse(), () => passed++);
  assert.equal(passed, 3);
});
