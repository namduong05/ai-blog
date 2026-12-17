export function loadRuntimeConfig(env = process.env) {
  const port = Number(env.PORT ?? 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }

  const origins = (env.CLIENT_ORIGINS ?? (env.NODE_ENV === "production" ? "" : "http://localhost:5173"))
    .split(",").map((origin) => origin.trim()).filter(Boolean);
  if (origins.some((origin) => {
    try {
      const url = new URL(origin);
      return !["http:", "https:"].includes(url.protocol) || url.origin !== origin;
    } catch {
      return true;
    }
  })) {
    throw new Error("CLIENT_ORIGINS must contain HTTP(S) origins without paths or trailing slashes");
  }
  const proxyHops = Number(env.TRUST_PROXY_HOPS ?? 0);
  if (!Number.isInteger(proxyHops) || proxyHops < 0) {
    throw new Error("TRUST_PROXY_HOPS must be a nonnegative integer");
  }
  return { port, origins, proxyHops };
}

export function validateRequiredEnv(env = process.env) {
  const required = ["CONNECTION_STRING", "JWT_ACCESS_TOKEN", "JWT_REFRESH_TOKEN"];
  const missing = required.filter((name) => !env[name]?.trim());
  if (missing.length) throw new Error("Missing environment variables: " + missing.join(", "));
  if (env.JWT_ACCESS_TOKEN === env.JWT_REFRESH_TOKEN) throw new Error("JWT secrets must be different");
}
