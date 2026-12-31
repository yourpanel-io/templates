// Ghostfolio: Investment portfolio tracker.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const redis = name + "-redis";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "16" } });
  services.push({ type: "redis", data: { serviceName: redis, version: "7.4" } });
  const app = { serviceName: name, image: input.image, port: 3333 };
  app.env = [
    "DATABASE_URL=" + ref(db, "url") + "?connect_timeout=300",
    "REDIS_HOST=" + ref(redis, "host"),
    "REDIS_PORT=" + ref(redis, "port"),
    "REDIS_PASSWORD=" + ref(redis, "password"),
    "ACCESS_TOKEN_SALT=" + ctx.randomString(40),
    "JWT_SECRET_KEY=" + ctx.randomString(48),
    "ROOT_URL=" + ctx.url(name),
  ].join("\n");
  services.push({ type: "app", data: app });
  return { services };
}
