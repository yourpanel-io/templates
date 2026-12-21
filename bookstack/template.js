// BookStack: wiki and documentation.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const services = [{ type: "mariadb", data: { serviceName: db } }];
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "APP_URL=" + ctx.url(name),
    "APP_KEY=" + ctx.randomString(32),
    "DB_HOST=" + ref("host"),
    "DB_PORT=" + ref("port"),
    "DB_USERNAME=" + ref("user"),
    "DB_PASSWORD=" + ref("password"),
    "DB_DATABASE=" + ref("database"),
    "PUID=1000",
    "PGID=1000",
  ].join("\n");
  app.mounts = [{ name: "config", mountPath: "/config", sizeGB: 3 }];
  services.push({ type: "app", data: app });
  return { services };
}
