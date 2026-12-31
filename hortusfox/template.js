// HortusFox: Plant care for households and groups.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  services.push({ type: "mariadb", data: { serviceName: db } });
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "APP_ADMIN_EMAIL=" + input.adminEmail,
    "APP_ADMIN_PASSWORD=" + input.adminPassword,
    "APP_TIMEZONE=" + input.timezone,
    "APP_DEBUG=false",
    "DB_HOST=" + ref("host"),
    "DB_PORT=" + ref("port"),
    "DB_DATABASE=" + ref("database"),
    "DB_USERNAME=" + ref("user"),
    "DB_PASSWORD=" + ref("password"),
    "DB_CHARSET=utf8mb4",
  ].join("\n");
  app.mounts = [
    { name: "images", mountPath: "/var/www/html/public/img", sizeGB: 3 },
    { name: "attachments", mountPath: "/var/www/html/public/attachments", sizeGB: 1 },
    { name: "backup", mountPath: "/var/www/html/public/backup", sizeGB: 1 },
    { name: "themes", mountPath: "/var/www/html/public/themes", sizeGB: 1 },
    { name: "migrations", mountPath: "/var/www/html/app/migrations", sizeGB: 1 },
    { name: "logs", mountPath: "/var/www/html/app/logs", sizeGB: 1 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
