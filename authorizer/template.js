// Authorizer: Sign-in for your applications.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const redis = name + "-redis";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "DATABASE_URL=postgres://" + ref(db, "user") + ":" + ref(db, "password") + "@" + ref(db, "host") + ":" + ref(db, "port") + "/" + ref(db, "database") + "?sslmode=disable",
    "REDIS_URL=" + ref(redis, "url"),
    "AUTHORIZER_URL=" + ctx.url(name),
    "CLIENT_ID=" + ctx.randomString(32),
    "CLIENT_SECRET=" + ctx.randomString(48),
    "ADMIN_SECRET=" + input.adminSecret,
    "JWT_SECRET=" + ctx.randomString(48),
    "ENCRYPTION_KEY=" + ctx.randomString(48),
  ].join("\n");
  // Authorizer takes its settings as flags only.
  app.command = [
    "exec ./authorizer",
    "--database-type=postgres",
    "--database-url=\"$DATABASE_URL\"",
    "--redis-url=\"$REDIS_URL\"",
    "--url=\"$AUTHORIZER_URL\"",
    "--allowed-origins=\"$AUTHORIZER_URL\"",
    "--client-id=\"$CLIENT_ID\"",
    "--client-secret=\"$CLIENT_SECRET\"",
    "--admin-secret=\"$ADMIN_SECRET\"",
    "--jwt-type=HS256",
    "--jwt-secret=\"$JWT_SECRET\"",
    "--encryption-key=\"$ENCRYPTION_KEY\"",
  ].join(" ");
  return {
    services: [
      { type: "postgres", data: { serviceName: db, version: "16" } },
      { type: "redis", data: { serviceName: redis, version: "7.4" } },
      { type: "app", data: app },
    ],
  };
}
