const mongoose = require("mongoose");

const sanitizeMongoMessage = (message = "") => String(message)
  .replace(/mongodb(?:\+srv)?:\/\/[^\s]+/gi, "[connection-string omitted]")
  .replace(/\b(username|password|user|pwd)\s*[=:]\s*[^\s,;]+/gi, "$1=[redacted]")
  .slice(0, 300);

const logMongoDiagnostics = (error) => {
  const servers = error?.reason?.servers;
  const serverSummary = servers && typeof servers.values === "function"
    ? Array.from(servers.values()).map((server) => ({
        type: server.type || server?.description || null,
        errorName: server.error?.name || null,
        errorCode: server.error?.code || server.error?.errno || null,
        causeName: server.error?.cause?.name || null,
        causeCode: server.error?.cause?.code || server.error?.cause?.errno || null
      }))
    : [];

  const cause = error?.cause || null;
  console.error("[MongoDB diagnostics]", {
    name: error?.name || null,
    code: error?.code || null,
    message: sanitizeMongoMessage(error?.message),
    topology: error?.reason?.type || error?.reason?.topologyDescription?.type || null,
    serverSelection: serverSummary.length > 0 ? serverSummary : null,
    cause: cause ? {
      name: cause.name || null,
      code: cause.code || cause.errno || null
    } : null
  });
};

const classifyMongoError = (error) => {
  const code = Number(error?.code);
  const serverErrors = error?.reason?.servers;
  const serverCodes = serverErrors && typeof serverErrors.values === "function"
    ? Array.from(serverErrors.values()).flatMap((server) => [
        server.error?.code,
        server.error?.cause?.code,
        server.error?.cause?.errno
      ])
    : [];
  const causeCode = error?.cause?.code || error?.cause?.errno || serverCodes.find(Boolean);

  if ([18, 8000].includes(code)) {
    return "authentication failed";
  }

  if (error?.name === "MongoParseError") {
    return "invalid connection string format";
  }

  if (causeCode === "ENOTFOUND") {
    return "DNS resolution failed";
  }

  if (causeCode === "ECONNREFUSED") {
    return "connection refused; start the local MongoDB service or configure MONGO_URI for a reachable database";
  }

  if (["ETIMEDOUT", "ECONNRESET", "EHOSTUNREACH"].includes(causeCode)) {
    return "network connection failed";
  }

  if (error?.name === "MongooseServerSelectionError") {
    return "network, DNS, or Atlas access configuration prevented server selection";
  }

  return "connection failed";
};

const mongoDb = async () => {
  const mongoUri = (process.env.MONGO_URI || process.env.MONGODB_URI || "").trim();

  if (!mongoUri) {
    throw new Error("MongoDB configuration error: MONGO_URI is missing");
  }

  let parsedUri;
  try {
    parsedUri = new URL(mongoUri);
  } catch {
    throw new Error("MongoDB configuration error: invalid MONGO_URI format");
  }

  if (!["mongodb:", "mongodb+srv:"].includes(parsedUri.protocol)) {
    throw new Error("MongoDB configuration error: MONGO_URI must use mongodb:// or mongodb+srv://");
  }

  try {
    const connection = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 15000
    });

    await mongoose.connection.db.admin().ping();
    console.log("MongoDB connected and verified successfully");
    return connection;
  } catch (error) {
    logMongoDiagnostics(error);
    const category = classifyMongoError(error);
    throw new Error(`MongoDB ${category}`);
  }
};

module.exports = { mongoDb };
