import dotenv from "dotenv";

dotenv.config();

const port = Number(process.env.PORT); // port 5000 is reserved by macOS AirPlay Receiver

function requireEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} environment variable is required`);
  }

  return value;
}

function parseClientOrigins(value: string | undefined) {
  if (!value) {
    throw new Error("CLIENT_ORIGIN environment variable is required");
  }

  return value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number.isFinite(port) ? port : 8000,
  mongoUri:
    process.env.NODE_ENV === "test"
      ? process.env.MONGO_URI_TEST
      : process.env.MONGO_URI,
  mongoUriTest: process.env.MONGO_URI_TEST,
  jwtSecret: requireEnv("JWT_SECRET"),
  jwtRefreshSecret: requireEnv("JWT_REFRESH_SECRET"),
  clientOrigins: parseClientOrigins(process.env.CLIENT_ORIGIN),
  // Storage (object upload) config. Intentionally optional at boot time —
  // only required once a signed-url request actually needs the provider,
  // so the rest of the API keeps working in environments without cloud
  // storage configured (e.g. running unit tests).
  gcsProjectId: process.env.GCS_PROJECT_ID,
  // Preferred: individual fields lifted straight from the service account
  // JSON key (easier to set one-by-one than pasting a single-line blob).
  gcsClientEmail: process.env.GCS_CLIENT_EMAIL,
  gcsPrivateKey: process.env.GCS_PRIVATE_KEY,
  // Fallback: full service account JSON as one string, if you'd rather set
  // just one variable.
  gcsKeyJson: process.env.GOOGLE_CLOUD_KEY_JSON,
  gcsPublicBucket: process.env.GCS_PUBLIC_BUCKET,
  gcsPrivateBucket: process.env.GCS_PRIVATE_BUCKET,
  gcsSignedUrlExpirySeconds: Number(process.env.GCS_SIGNED_URL_EXPIRY_SECONDS) || 15 * 60,
  // Short-lived read URLs handed out to conversation participants so they can
  // view/download chat attachments stored in the private bucket.
  gcsReadUrlExpirySeconds: Number(process.env.GCS_READ_URL_EXPIRY_SECONDS) || 5 * 60
};
