// Baserow: No-code database and app builder.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const redis = name + "-redis";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "16" } });
  services.push({ type: "redis", data: { serviceName: redis, version: "7.4" } });
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "BASEROW_PUBLIC_URL=" + ctx.url(name),
    "BASEROW_CADDY_ADDRESSES=:80",
    "BASEROW_ENABLE_SECURE_PROXY_SSL_HEADER=yes",
    "SECRET_KEY=" + ctx.randomString(50),
    "DATABASE_HOST=" + ref(db, "host"),
    "DATABASE_PORT=" + ref(db, "port"),
    "DATABASE_NAME=" + ref(db, "database"),
    "DATABASE_USER=" + ref(db, "user"),
    "DATABASE_PASSWORD=" + ref(db, "password"),
    "REDIS_URL=" + ref(redis, "url"),
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/baserow/data", sizeGB: 5 }];
  services.push({ type: "app", data: app });
  return { services };
}
