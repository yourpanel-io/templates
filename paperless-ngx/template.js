// Paperless-ngx: document management.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const cache = name + "-redis";
  const ref = (key) => "${" + db + "." + key + "}";
  const services = [
    { type: "postgres", data: { serviceName: db } },
    { type: "redis", data: { serviceName: cache } },
  ];
  const app = { serviceName: name, image: input.image, port: 8000 };
  app.env = [
    "PAPERLESS_URL=" + ctx.url(name),
    "PAPERLESS_SECRET_KEY=" + ctx.randomString(50),
    "PAPERLESS_REDIS=${" + cache + ".url}",
    "PAPERLESS_DBHOST=" + ref("host"),
    "PAPERLESS_DBPORT=" + ref("port"),
    "PAPERLESS_DBUSER=" + ref("user"),
    "PAPERLESS_DBPASS=" + ref("password"),
    "PAPERLESS_DBNAME=" + ref("database"),
    "PAPERLESS_ADMIN_USER=admin",
    "PAPERLESS_ADMIN_PASSWORD=" + input.adminPassword,
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/usr/src/paperless/data", sizeGB: 2 },
    { name: "media", mountPath: "/usr/src/paperless/media", sizeGB: 10 },
    { name: "consume", mountPath: "/usr/src/paperless/consume", sizeGB: 2 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
