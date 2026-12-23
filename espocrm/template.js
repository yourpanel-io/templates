// EspoCRM: Customer relationship management.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "ESPOCRM_DATABASE_PLATFORM=Mysql",
    "ESPOCRM_DATABASE_HOST=" + ref("host"),
    "ESPOCRM_DATABASE_PORT=" + ref("port"),
    "ESPOCRM_DATABASE_NAME=" + ref("database"),
    "ESPOCRM_DATABASE_USER=" + ref("user"),
    "ESPOCRM_DATABASE_PASSWORD=" + ref("password"),
    "ESPOCRM_ADMIN_USERNAME=" + input.adminUser,
    "ESPOCRM_ADMIN_PASSWORD=" + input.adminPassword,
    "ESPOCRM_SITE_URL=" + ctx.url(name),
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/var/www/html/data", sizeGB: 3 },
    { name: "custom", mountPath: "/var/www/html/custom", sizeGB: 1 },
    { name: "client-custom", mountPath: "/var/www/html/client/custom", sizeGB: 1 },
  ];
  // The background jobs run beside the web server, as both need the same files.
  // The job runner leaves at once until the installation is finished.
  app.command =
    "(while true; do docker-daemon.sh; sleep 30; done) & exec docker-entrypoint.sh apache2-foreground";
  return {
    services: [
      { type: "mariadb", data: { serviceName: db } },
      { type: "app", data: app },
    ],
  };
}
