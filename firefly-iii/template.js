// Firefly III: Personal finance manager.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  // Must be exactly 32 characters, as the app asks.
  const cronToken = ctx.randomString(32);
  const services = [];
  services.push({ type: "mariadb", data: { serviceName: db, version: "11.4" } });
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "APP_ENV=production",
    "APP_DEBUG=false",
    "APP_KEY=" + ctx.randomString(32),
    "APP_URL=" + ctx.url(name),
    "SITE_OWNER=" + "admin@" + ctx.domain(name),
    "TRUSTED_PROXIES=**",
    "TZ=" + input.timezone,
    "DB_CONNECTION=mysql",
    "DB_HOST=" + ref("host"),
    "DB_PORT=" + ref("port"),
    "DB_DATABASE=" + ref("database"),
    "DB_USERNAME=" + ref("user"),
    "DB_PASSWORD=" + ref("password"),
    "STATIC_CRON_TOKEN=" + cronToken,
  ].join("\n");
  app.mounts = [{ name: "upload", mountPath: "/var/www/html/storage/upload", sizeGB: 5 }];
  services.push({ type: "app", data: app });
  const cron = { serviceName: name + "-cron", image: input.cronImage };
  cron.command = "echo '0 3 * * * wget -qO- http://" + name + ":8080/api/v1/cron/" + cronToken + "' | crontab - && exec crond -f -l 2";
  services.push({ type: "app", data: cron });
  return { services };
}
