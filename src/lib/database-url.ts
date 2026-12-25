/** The connection string, or a clear explanation of what is missing. Used by the app, migrations and seed. */
export function requireDatabaseUrl(url = process.env.DATABASE_URL) {
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env or set it in your host's settings.");
  if (!/^postgres(ql)?:\/\//.test(url)) throw new Error("DATABASE_URL must be a PostgreSQL URL (postgresql://...).");
  return url;
}
