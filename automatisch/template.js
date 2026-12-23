// Automatisch: Workflow automation.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const redis = name + "-redis";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const shared = [
    "APP_ENV=production",
    "POSTGRES_HOST=" + ref(db, "host"),
    "POSTGRES_PORT=" + ref(db, "port"),
    "POSTGRES_DATABASE=" + ref(db, "database"),
    "POSTGRES_USERNAME=" + ref(db, "user"),
    "POSTGRES_PASSWORD=" + ref(db, "password"),
    "REDIS_HOST=" + ref(redis, "host"),
    "REDIS_PORT=" + ref(redis, "port"),
    "REDIS_PASSWORD=" + ref(redis, "password"),
    "ENCRYPTION_KEY=" + ctx.randomString(48),
    "WEBHOOK_SECRET_KEY=" + ctx.randomString(48),
    "APP_SECRET_KEY=" + ctx.randomString(48),
    "HOST=" + ctx.domain(name),
    "PROTOCOL=https",
    "PORT=3000",
    "API_URL=" + ctx.url(name),
    "WEB_APP_URL=" + ctx.url(name),
    "WEBHOOK_URL=" + ctx.url(name),
    // No default account with a known password: the first one is made on /installation.
    "DISABLE_SEED_USER=true",
  ];
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = shared.join("\n");
  app.mounts = [{ name: "storage", mountPath: "/automatisch/storage", sizeGB: 2 }];
  const worker = { serviceName: name + "-worker", image: input.image };
  worker.env = shared.concat(["WORKER=true"]).join("\n");
  return {
    services: [
      { type: "postgres", data: { serviceName: db, version: "16" } },
      { type: "redis", data: { serviceName: redis, version: "7.4" } },
      { type: "app", data: app },
      { type: "app", data: worker },
    ],
  };
}
