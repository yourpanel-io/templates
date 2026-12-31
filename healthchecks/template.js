// Healthchecks: Cron job monitoring.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "17" } });
  const app = { serviceName: name, image: input.image, port: 8000 };
  app.env = [
    "DB=postgres",
    "DB_HOST=" + ref("host"),
    "DB_PORT=" + ref("port"),
    "DB_NAME=" + ref("database"),
    "DB_USER=" + ref("user"),
    "DB_PASSWORD=" + ref("password"),
    "DB_SSLMODE=disable",
    "DEBUG=False",
    "SECRET_KEY=" + ctx.randomString(50),
    "SITE_ROOT=" + ctx.url(name),
    "SITE_NAME=Healthchecks",
    "ALLOWED_HOSTS=*",
    "PING_ENDPOINT=" + ctx.url(name) + "/ping/",
    "PING_EMAIL_DOMAIN=" + ctx.domain(name),
    "DEFAULT_FROM_EMAIL=healthchecks@" + ctx.domain(name),
    "REGISTRATION_OPEN=False",
    "GUNICORN_PORT=8000",
    "ADMIN_EMAIL=" + input.adminEmail,
    "ADMIN_PASSWORD=" + input.adminPassword,
  ].join("\n");
  // Makes the admin account once; on later starts the email is taken and the step is skipped.
  app.command = "./manage.py migrate && (./manage.py createsuperuser --email \"$ADMIN_EMAIL\" --password \"$ADMIN_PASSWORD\" < /dev/null || true) && exec ./run.sh";
  services.push({ type: "app", data: app });
  return { services };
}
