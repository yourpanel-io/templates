// Nextcloud: Files, calendars and contacts.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const dbData = { serviceName: db };
  services.push({ type: "postgres", data: dbData });
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "POSTGRES_HOST=" + ref("host"),
    "POSTGRES_DB=" + ref("database"),
    "POSTGRES_USER=" + ref("user"),
    "POSTGRES_PASSWORD=" + ref("password"),
    "NEXTCLOUD_ADMIN_USER=" + input.adminUser,
    "NEXTCLOUD_ADMIN_PASSWORD=" + input.adminPassword,
    "NEXTCLOUD_TRUSTED_DOMAINS=" + domain,
    "OVERWRITEPROTOCOL=https",
    "OVERWRITECLIURL=https://" + domain,
    "TRUSTED_PROXIES=10.42.0.0/16",
  ].join("\n");
  app.mounts = [{ name: "html", mountPath: "/var/www/html", sizeGB: input.disk }];
  services.push({ type: "app", data: app });
  return { services };
}
