const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

const envPath = path.resolve(__dirname, "../.env");
const processKeyBeforeLoad = process.env.OPENAI_API_KEY;
const fileKey = fs.existsSync(envPath)
  ? dotenv.parse(fs.readFileSync(envPath)).OPENAI_API_KEY
  : undefined;

require("../src/config/env");

const effectiveKey = process.env.OPENAI_API_KEY;
const processKeyIsSet = Boolean(processKeyBeforeLoad);
const fileKeyIsSet = Boolean(fileKey);

console.log(`backend/.env exists: ${fs.existsSync(envPath)}`);
console.log(`OPENAI_API_KEY is configured: ${Boolean(effectiveKey)}`);
if (processKeyIsSet) {
  console.log("OPENAI_API_KEY source: inherited process environment");
  if (fileKeyIsSet) {
    console.log(
      `Inherited value matches backend/.env: ${processKeyBeforeLoad === fileKey}`
    );
  }
} else if (fileKeyIsSet) {
  console.log("OPENAI_API_KEY source: backend/.env");
} else {
  console.log("OPENAI_API_KEY source: not configured");
}

const classifyError = (error) => {
  const status = Number(error.status);
  const code = String(error.code || "").toLowerCase();

  if (status === 401 || code === "invalid_api_key") {
    return "The configured key is invalid, revoked, or expired.";
  }
  if (code === "insufficient_quota") {
    return "The key authenticated, but the project has insufficient quota.";
  }
  if (status === 403 || code === "permission_denied") {
    return "The key authenticated, but lacks permission for this request.";
  }
  if (status === 404 || code === "model_not_found") {
    return "The requested API resource or model is not available to this project.";
  }
  if (status === 429) {
    return "The request was rate-limited; this is not an invalid-key response.";
  }
  if (!status) {
    return "The API could not be reached; check network, DNS, proxy, or TLS connectivity.";
  }
  return `The API returned an unexpected error (HTTP ${status}).`;
};

const main = async () => {
  if (!effectiveKey) {
    console.error("Diagnostic stopped: configure OPENAI_API_KEY in backend/.env or the backend process environment.");
    process.exitCode = 1;
    return;
  }

  const openai = require("../src/config/openai");
  try {
    const models = await openai.models.list();
    const configuredModelAvailable = models.data.some((model) => model.id === "gpt-5-mini");
    console.log("OpenAI authentication check passed (models.list; no prompt sent).");
    if (configuredModelAvailable) {
      console.log("Configured model gpt-5-mini is listed for this key.");
    } else {
      console.error("The key authenticated, but gpt-5-mini is not listed for this project; check model access.");
      process.exitCode = 1;
    }
  } catch (error) {
    console.error(`OpenAI authentication check failed: ${classifyError(error)}`);
    process.exitCode = 1;
  }
};

main().catch(() => {
  console.error("OpenAI diagnostic failed unexpectedly; details were suppressed to avoid exposing credentials.");
  process.exitCode = 1;
});
