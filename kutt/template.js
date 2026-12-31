// Kutt: URL shortener.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const redis = name + "-redis";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "17" } });
  services.push({ type: "redis", data: { serviceName: redis, version: "7.4" } });
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "DEFAULT_DOMAIN=" + ctx.domain(name),
    "JWT_SECRET=" + ctx.randomString(64),
    "TRUST_PROXY=true",
    "DB_CLIENT=pg",
    "DB_HOST=" + ref(db, "host"),
    "DB_PORT=" + ref(db, "port"),
    "DB_NAME=" + ref(db, "database"),
    "DB_USER=" + ref(db, "user"),
    "DB_PASSWORD=" + ref(db, "password"),
    "REDIS_ENABLED=true",
    "REDIS_HOST=" + ref(redis, "host"),
    "REDIS_PORT=" + ref(redis, "port"),
    "REDIS_PASSWORD=" + ref(redis, "password"),
  ].join("\n");
  app.mounts = [{ name: "custom", mountPath: "/kutt/custom", sizeGB: 1 }];
  services.push({ type: "app", data: app });
  return { services };
}
