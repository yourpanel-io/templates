// Ampache: music and video streaming.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 80 };
  const env = [
    "DB_NAME=ampache",
    "DB_HOST=localhost",
    "MYSQL_USER=ampache_db",
    "MYSQL_PASS=" + ctx.randomPassword(),
    "AMPACHE_ADMIN_USER=" + input.adminUser,
    "AMPACHE_ADMIN_EMAIL=" + input.adminEmail,
    "AMPACHE_ADMIN_PASSWORD=" + input.adminPassword,
  ];
  app.env = env.join("\n");
  app.mounts = [
    { name: "media", mountPath: "/media", sizeGB: 20 },
    { name: "database", mountPath: "/var/lib/mysql", sizeGB: 4 },
    { name: "config", mountPath: "/var/www/config", sizeGB: 1 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
