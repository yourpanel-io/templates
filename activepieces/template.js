// Activepieces: workflow automation.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const redis = name + "-redis";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "17" } });
  services.push({ type: "redis", data: { serviceName: redis, version: "7.4" } });
  const app = { serviceName: name, image: input.image, port: 80 };
  const env = [
    "AP_FRONTEND_URL=" + ctx.url(name),
    "AP_ENVIRONMENT=prod",
    "AP_EXECUTION_MODE=UNSANDBOXED",
    "AP_ENCRYPTION_KEY=" + ctx.randomString(32),
    "AP_JWT_SECRET=" + ctx.randomString(64),
    "AP_DB_TYPE=POSTGRES",
    "AP_POSTGRES_HOST=" + ref(db, "host"),
    "AP_POSTGRES_PORT=" + ref(db, "port"),
    "AP_POSTGRES_DATABASE=" + ref(db, "database"),
    "AP_POSTGRES_USERNAME=" + ref(db, "user"),
    "AP_POSTGRES_PASSWORD=" + ref(db, "password"),
    "AP_REDIS_HOST=" + ref(redis, "host"),
    "AP_REDIS_PORT=" + ref(redis, "port"),
    "AP_REDIS_PASSWORD=" + ref(redis, "password"),
  ];
  app.env = env.join("\n");
  app.mounts = [
    { name: "cache", mountPath: "/usr/src/app/cache", sizeGB: 5 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
