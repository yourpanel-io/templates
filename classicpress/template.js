// ClassicPress: Content management system.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const services = [];
  services.push({ type: "mariadb", data: { serviceName: db, version: "11.4" } });
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "CLASSICPRESS_DB_HOST=" + ref(db, "host") + ":" + ref(db, "port"),
    "CLASSICPRESS_DB_NAME=" + ref(db, "database"),
    "CLASSICPRESS_DB_USER=" + ref(db, "user"),
    "CLASSICPRESS_DB_PASSWORD=" + ref(db, "password"),
    "CLASSICPRESS_AUTH_KEY=" + ctx.randomString(64),
    "CLASSICPRESS_SECURE_AUTH_KEY=" + ctx.randomString(64),
    "CLASSICPRESS_LOGGED_IN_KEY=" + ctx.randomString(64),
    "CLASSICPRESS_NONCE_KEY=" + ctx.randomString(64),
    "CLASSICPRESS_AUTH_SALT=" + ctx.randomString(64),
    "CLASSICPRESS_SECURE_AUTH_SALT=" + ctx.randomString(64),
    "CLASSICPRESS_LOGGED_IN_SALT=" + ctx.randomString(64),
    "CLASSICPRESS_NONCE_SALT=" + ctx.randomString(64),
  ].join("\n");
  app.mounts = [
    { name: "site", mountPath: "/var/www/html", sizeGB: 5 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
