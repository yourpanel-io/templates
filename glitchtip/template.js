// GlitchTip: Error tracking and uptime monitoring.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const redis = name + "-redis";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "17" } });
  services.push({ type: "redis", data: { serviceName: redis, version: "7.4" } });
  const app = { serviceName: name, image: input.image, port: 8000 };
  app.env = [
    "DATABASE_URL=" + ref(db, "url"),
    "VALKEY_URL=" + ref(redis, "url"),
    "SECRET_KEY=" + ctx.randomString(50),
    "PORT=8000",
    "GLITCHTIP_DOMAIN=" + ctx.url(name),
    "CSRF_TRUSTED_ORIGINS=" + ctx.url(name),
    "DEFAULT_FROM_EMAIL=glitchtip@" + ctx.domain(name),
    "ENABLE_USER_REGISTRATION=true",
    "GLITCHTIP_MAX_EVENT_LIFE_DAYS=90",
  ].join("\n");
  app.mounts = [{ name: "uploads", mountPath: "/code/uploads", sizeGB: 2 }];
  services.push({ type: "app", data: app });
  return { services };
}
