// AFFiNE: docs, whiteboards and tables.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const redis = name + "-redis";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "16" } });
  services.push({ type: "redis", data: { serviceName: redis, version: "7.4" } });
  const app = { serviceName: name, image: input.image, port: 3010 };
  app.command = "node ./scripts/self-host-predeploy.js && exec node ./dist/main.js";
  const env = [
    "DATABASE_URL=" + ref(db, "url"),
    "REDIS_SERVER_HOST=" + ref(redis, "host"),
    "REDIS_SERVER_PORT=" + ref(redis, "port"),
    "REDIS_SERVER_PASSWORD=" + ref(redis, "password"),
    "AFFINE_SERVER_EXTERNAL_URL=" + ctx.url(name),
    "AFFINE_SERVER_HOST=" + ctx.domain(name),
    "AFFINE_SERVER_HTTPS=true",
    "AFFINE_SERVER_PORT=3010",
    "DEPLOYMENT_TYPE=selfhosted",
  ];
  app.env = env.join("\n");
  app.mounts = [
    { name: "storage", mountPath: "/root/.affine/storage", sizeGB: 10 },
    { name: "config", mountPath: "/root/.affine/config", sizeGB: 1 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
