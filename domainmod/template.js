// DomainMOD: Domain and asset records.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "TZ=UTC",
    "DOMAINMOD_DATABASE_HOST=" + ref("host"),
    "DOMAINMOD_DATABASE=" + ref("database"),
    "DOMAINMOD_USER=" + ref("user"),
    "DOMAINMOD_PASSWORD=" + ref("password"),
    "DOMAINMOD_SECRET_KEY=" + ctx.randomString(64),
  ].join("\n");
  app.mounts = [{ name: "html", mountPath: "/var/www/html", sizeGB: 2 }];
  return {
    services: [
      { type: "mariadb", data: { serviceName: db } },
      { type: "app", data: app },
    ],
  };
}
