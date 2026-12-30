const apiBaseUrl = (process.env.API_BASE_URL || "http://localhost:5000/api").replace(/\/+$/, "");
const frontendUrl = process.env.FRONTEND_URL || "http://127.0.0.1:5173/";
const checkFrontendOnly = process.argv.includes("--frontend");
const timeoutMs = 7000;

if (typeof globalThis.fetch !== "function") {
  console.error("FAIL Built-in fetch is unavailable. Run this script with Node.js 18 or newer.");
  process.exit(1);
}

// Each tuple is: method, actual route relative to /api, expected HTTP status, safe request body.
// Invalid identifiers are rejected before a database lookup or write in these controllers.
const apiChecks = [
  // Appointments: list and query checks are read-only; malformed patient/record IDs exercise early validation.
  ["GET", "appointments", 200],
  ["GET", "appointments?page=1&limit=1&search=smoke", 200],
  ["GET", "appointments/not-an-object-id", 400],
  ["POST", "appointments", 400, { patient: "invalid" }],
  ["PUT", "appointments/not-an-object-id", 400, {}],
  ["DELETE", "appointments/not-an-object-id", 400],

  // Samples: malformed patient IDs are rejected before sample creation; malformed record IDs avoid DB writes.
  ["GET", "samples", 200],
  ["GET", "samples?page=1&limit=1&search=smoke", 200],
  ["GET", "samples/not-an-object-id", 400],
  ["POST", "samples", 400, { patient: "invalid", test: "invalid" }],
  ["PUT", "samples/not-an-object-id", 400, {}],
  ["DELETE", "samples/not-an-object-id", 400],

  // Test results: malformed IDs are checked before loading or changing result documents.
  ["GET", "test-results", 200],
  ["GET", "test-results?page=1&limit=1&search=smoke", 200],
  ["GET", "test-results/not-an-object-id", 400],
  ["POST", "test-results", 400, { patient: "invalid", test: "invalid" }],
  ["PUT", "test-results/not-an-object-id", 400, {}],
  ["DELETE", "test-results/not-an-object-id", 400],
  ["GET", "test-results/not-an-object-id/report", 400],
  ["GET", "test-results/history/not-an-object-id", 400],
  ["POST", "test-results/not-an-object-id/approve", 400, {}],

  // Billing: malformed patient, bill, and payment IDs are rejected before any bill/payment write.
  ["GET", "billing", 200],
  ["GET", "billing?page=1&limit=1&search=smoke", 200],
  ["GET", "billing/not-an-object-id", 400],
  ["POST", "billing", 400, { patient: "invalid", tests: [] }],
  ["PUT", "billing/not-an-object-id", 400, {}],
  ["DELETE", "billing/not-an-object-id", 400],
  ["GET", "billing/not-an-object-id/payments", 400],
  ["POST", "billing/not-an-object-id/payments", 400, { amount: 1, method: "Cash" }],
  ["POST", "billing/payments/not-an-object-id/refund", 400, {}],
];

const summarizeBody = (body) => {
  if (!body || typeof body !== "object") return "json=invalid";
  const pieces = [`success=${body.success === true ? "true" : body.success === false ? "false" : "missing"}`];
  if (Array.isArray(body.data)) pieces.push(`items=${body.data.length}`);
  if (body.pagination && typeof body.pagination === "object") {
    pieces.push(`page=${body.pagination.page ?? "?"}/${body.pagination.pages ?? "?"}`);
  }
  return pieces.join(" ");
};

const checkRequest = async ({ name, method, url, expectedStatus, body }) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const options = {
      method,
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      signal: controller.signal,
    };
    if (body !== undefined) options.body = JSON.stringify(body);
    const response = await fetch(url, options);
    let resultBody;
    try {
      resultBody = await response.json();
    } catch {
      resultBody = null;
    }
    const isExpectedError = expectedStatus >= 400;
    const bodyShapeOkay = resultBody && typeof resultBody === "object"
      && (isExpectedError ? resultBody.success === false : resultBody.success === true);
    const passed = response.status === expectedStatus && bodyShapeOkay;
    console.log(`${passed ? "PASS" : "FAIL"} ${name}: HTTP ${response.status}; expected ${expectedStatus}; ${summarizeBody(resultBody)}`);
    return passed;
  } catch (error) {
    const reason = error.name === "AbortError" ? "timeout" : (error.cause?.code || error.name || "connection error");
    console.log(`FAIL ${name}: ${reason}`);
    return false;
  } finally {
    clearTimeout(timeout);
  }
};

const main = async () => {
  const checks = checkFrontendOnly
    ? [{ name: "frontend root", method: "GET", url: frontendUrl, expectedStatus: 200 }]
    : apiChecks.map(([method, path, expectedStatus, body]) => ({
      name: `${method} /${path}`,
      method,
      url: new URL(path, `${apiBaseUrl}/`).toString(),
      expectedStatus,
      body,
    }));

  let passed = 0;
  let failed = 0;
  for (const check of checks) {
    if (await checkRequest(check)) passed += 1;
    else failed += 1;
  }

  console.log(`Smoke test summary: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
};

main();
