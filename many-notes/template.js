// Many Notes: Markdown notes in vaults.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "APP_URL=" + ctx.url(name),
    "PUID=1000",
    "PGID=1000",
  ].join("\n");
  app.mounts = [
    { name: "database", mountPath: "/var/www/html/database/sqlite", sizeGB: 1 },
    { name: "logs", mountPath: "/var/www/html/storage/logs", sizeGB: 1 },
    { name: "private", mountPath: "/var/www/html/storage/app/private", sizeGB: 5 },
    { name: "typesense", mountPath: "/var/www/html/typesense", sizeGB: 1 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
