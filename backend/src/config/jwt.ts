import { env } from "@config/env.js";

export const jwtConfig = {
  accessSecret: env.jwtSecret,
  refreshSecret: env.jwtRefreshSecret,
  // Dev: 1h30m (5400s), Production: 15m (900s)
  accessTokenExpiresIn: env.nodeEnv === "production" ? 900 : 5400,
  refreshTokenExpiresIn: "30d"
} as const;
