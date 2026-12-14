const LOCAL_DEV_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
];

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isLocalhostHostname = (hostname) =>
  hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";

const normalizeOrigin = (rawOrigin) => {
  const trimmed = String(rawOrigin || "").trim();
  if (!trimmed || trimmed === "*") {
    return { valid: false, reason: trimmed === "*" ? "wildcard '*' is not allowed" : "empty" };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { valid: false, reason: `unsupported protocol "${parsed.protocol}"` };
    }
    if (parsed.username || parsed.password) {
      return { valid: false, reason: "origin must not contain credentials" };
    }
    return { valid: true, origin: parsed.origin, hostname: parsed.hostname };
  } catch {
    return { valid: false, reason: "invalid URL" };
  }
};

const parseConfiguredOrigins = (env = process.env) => {
  const isProduction = env.NODE_ENV === "production";
  const allowedOrigins = new Set(isProduction ? [] : LOCAL_DEV_ORIGINS);
  const warnings = [];

  const rawEntries = [env.CORS_ORIGIN, env.FRONTEND_URL]
    .filter((value) => typeof value === "string" && value.trim())
    .flatMap((value) => value.split(","));

  for (const entry of rawEntries) {
    const trimmed = entry.trim();
    if (!trimmed) continue;

    const result = normalizeOrigin(trimmed);
    if (!result.valid) {
      warnings.push(`[CORS] Ignoring invalid origin "${trimmed}": ${result.reason}.`);
      continue;
    }

    if (isProduction && isLocalhostHostname(result.hostname)) {
      warnings.push(`[CORS] Ignoring localhost origin "${result.origin}" in production.`);
      continue;
    }

    allowedOrigins.add(result.origin);
  }

  let previewPattern = null;
  const allowVercelPreviews =
    String(env.CORS_ALLOW_VERCEL_PREVIEWS || "").trim().toLowerCase() === "true";

  if (allowVercelPreviews) {
    const projectName = String(env.VERCEL_PROJECT_NAME || "").trim().toLowerCase();
    const teamSlug = String(env.VERCEL_TEAM_SLUG || "").trim().toLowerCase();

    if (!/^[a-z0-9-]+$/.test(projectName)) {
      warnings.push(
        "[CORS] CORS_ALLOW_VERCEL_PREVIEWS is true, but VERCEL_PROJECT_NAME is missing or invalid; preview origins will not be auto-allowed."
      );
    } else if (teamSlug && !/^[a-z0-9-]+$/.test(teamSlug)) {
      warnings.push(
        "[CORS] VERCEL_TEAM_SLUG is invalid; preview origins will not be auto-allowed."
      );
    } else if (teamSlug) {
      previewPattern = new RegExp(
        `^https://${escapeRegExp(projectName)}-(?:git-[a-z0-9-]+-|[a-z0-9]+-)?${escapeRegExp(teamSlug)}\\.vercel\\.app$`
      );
    } else {
      previewPattern = new RegExp(
        `^https://${escapeRegExp(projectName)}-[a-z0-9-]+\\.vercel\\.app$`
      );
    }
  }

  if (isProduction && allowedOrigins.size === 0 && !previewPattern) {
    warnings.push(
      "[CORS] No production origins configured via CORS_ORIGIN or FRONTEND_URL; cross-origin browser requests will be rejected."
    );
  }

  return { allowedOrigins, previewPattern, warnings };
};

const createCorsOriginChecker = (env = process.env, { logWarnings = true } = {}) => {
  const { allowedOrigins, previewPattern, warnings } = parseConfiguredOrigins(env);

  if (logWarnings) {
    for (const warning of warnings) {
      console.warn(warning);
    }
  }

  const isOriginAllowed = (origin) => {
    if (!origin) return true;
    const normalized = normalizeOrigin(origin);
    if (!normalized.valid) return false;
    if (allowedOrigins.has(normalized.origin)) return true;
    if (previewPattern && previewPattern.test(normalized.origin)) return true;
    return false;
  };

  return { allowedOrigins, previewPattern, warnings, isOriginAllowed };
};

const createCorsOptions = (env = process.env, options = {}) => {
  const { isOriginAllowed } = createCorsOriginChecker(env, options);

  return {
    origin(origin, callback) {
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      }

      const error = new Error("Origin not allowed by CORS");
      error.statusCode = 403;
      error.code = "CORS_ORIGIN_DENIED";
      return callback(error);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: false,
    optionsSuccessStatus: 204,
  };
};

module.exports = {
  LOCAL_DEV_ORIGINS,
  normalizeOrigin,
  parseConfiguredOrigins,
  createCorsOriginChecker,
  createCorsOptions,
};
