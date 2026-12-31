// Kimai: Time tracking and invoicing.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  services.push({ type: "mysql", data: { serviceName: db, version: "8.4" } });
  const app = { serviceName: name, image: input.image, port: 8001 };
  app.env = [
    "DATABASE_URL=mysql://" + ref("user") + ":" + ref("password") + "@" + ref("host") + ":" + ref("port") + "/" + ref("database") + "?charset=utf8mb4&serverVersion=8.4.0",
    "APP_SECRET=" + ctx.randomString(48),
    "ADMINMAIL=" + input.adminEmail,
    "ADMINPASS=" + input.adminPassword,
    "TRUSTED_PROXIES=127.0.0.1,REMOTE_ADDR",
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/opt/kimai/var/data", sizeGB: 2 },
    { name: "plugins", mountPath: "/opt/kimai/var/plugins", sizeGB: 1 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
