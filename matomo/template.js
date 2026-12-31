// Matomo: Privacy-friendly web analytics.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  services.push({ type: "mariadb", data: { serviceName: db } });
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "MATOMO_DATABASE_HOST=" + ref("host") + ":" + ref("port"),
    "MATOMO_DATABASE_ADAPTER=mysql",
    "MATOMO_DATABASE_TABLES_PREFIX=matomo_",
    "MATOMO_DATABASE_USERNAME=" + ref("user"),
    "MATOMO_DATABASE_PASSWORD=" + ref("password"),
    "MATOMO_DATABASE_DBNAME=" + ref("database"),
  ].join("\n");
  app.mounts = [{ name: "html", mountPath: "/var/www/html", sizeGB: 5 }];
  services.push({ type: "app", data: app });
  return { services };
}
