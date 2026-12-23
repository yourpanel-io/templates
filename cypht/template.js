// Cypht: Webmail for several accounts.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "AUTH_USERNAME=" + input.username,
    "AUTH_PASSWORD=" + input.password,
    "DB_CONNECTION_TYPE=host",
    "DB_DRIVER=mysql",
    "DB_HOST=" + ref("host"),
    "DB_NAME=" + ref("database"),
    "DB_USER=" + ref("user"),
    "DB_PASS=" + ref("password"),
    "SESSION_TYPE=DB",
    "USER_CONFIG_TYPE=DB",
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/var/lib/hm3", sizeGB: 2 }];
  return {
    services: [
      { type: "mysql", data: { serviceName: db, version: "8.4" } },
      { type: "app", data: app },
    ],
  };
}
