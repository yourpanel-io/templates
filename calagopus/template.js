// Calagopus: Game server management panel.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const cache = name + "-cache";
  const app = { serviceName: name, image: input.image, port: 8000 };
  app.env = [
    "REDIS_URL=${" + cache + ".url}",
    "DATABASE_URL=postgresql://${" + db + ".user}:${" + db + ".password}@${" + db + ".host}:${" + db + ".port}/${" + db + ".database}",
    "DATABASE_MIGRATE=true",
    "PORT=8000",
    "APP_PRIMARY=true",
    "APP_DEBUG=false",
    "APP_ENABLE_WINGS_PROXY=true",
    "APP_LOG_DIRECTORY=/var/log/calagopus",
    "APP_ENCRYPTION_KEY=" + ctx.randomString(48),
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/var/lib/calagopus", sizeGB: 5 },
    { name: "logs", mountPath: "/var/log/calagopus", sizeGB: 1 },
  ];
  return { services: [{ type: "postgres", data: { serviceName: db } }, { type: "redis", data: { serviceName: cache } }, { type: "app", data: app }] };
}
