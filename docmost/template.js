// Docmost: Collaborative wiki and documentation.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const dbData = { serviceName: db };
  const cache = name + "-cache"; services.push({ type: "redis", data: { serviceName: cache } });
  services.push({ type: "postgres", data: dbData });
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "APP_URL=https://" + domain,
    "APP_SECRET=" + ctx.randomString(48),
    "DATABASE_URL=" + ref("url") + "?schema=public",
    "REDIS_URL=${" + cache + ".url}",
  ].join("\n");
  app.mounts = [{ name: "storage", mountPath: "/app/data/storage", sizeGB: 5 }];
  services.push({ type: "app", data: app });
  return { services };
}
