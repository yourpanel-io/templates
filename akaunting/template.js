// Akaunting: accounting for small businesses.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const services = [];
  services.push({ type: "mysql", data: { serviceName: db, version: "8.4" } });
  const app = { serviceName: name, image: input.image, port: 80 };
  app.command = "if grep -qs '^APP_INSTALLED=true' /var/www/html/.env; then export AKAUNTING_SETUP=false; fi; exec /usr/local/bin/akaunting.sh --start";
  const env = [
    "APP_URL=" + ctx.url(name),
    "LOCALE=" + input.locale,
    "AKAUNTING_SETUP=true",
    "AKAUNTING_SETUP_TIMEOUT=600",
    "AKAUNTING_SETUP_RETRY_INTERVAL=10",
    "DB_HOST=" + ref(db, "host"),
    "DB_PORT=" + ref(db, "port"),
    "DB_NAME=" + ref(db, "database"),
    "DB_USERNAME=" + ref(db, "user"),
    "DB_PASSWORD=" + ref(db, "password"),
    "DB_PREFIX=" + ctx.randomString(3).toLowerCase() + "_",
    "COMPANY_NAME=" + input.companyName,
    "COMPANY_EMAIL=" + input.adminEmail,
    "ADMIN_EMAIL=" + input.adminEmail,
    "ADMIN_PASSWORD=" + input.adminPassword,
  ];
  app.env = env.join("\n");
  app.mounts = [
    { name: "html", mountPath: "/var/www/html", sizeGB: 5 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
