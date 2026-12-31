// Kestra: Workflow orchestration in YAML.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "KDB_HOST=" + ref("host"),
    "KDB_PORT=" + ref("port"),
    "KDB_NAME=" + ref("database"),
    "KDB_USER=" + ref("user"),
    "KDB_PASSWORD=" + ref("password"),
    "KESTRA_PUBLIC_URL=" + ctx.url(name) + "/",
  ].join("\n");
  // Kestra reads its configuration as YAML from KESTRA_CONFIGURATION; it is
  // put together here from the database's details. Internal storage lives in
  // the home folder, which belongs to the image's own user.
  app.command = [
    "export KESTRA_CONFIGURATION=\"",
    "datasources:",
    "  postgres:",
    "    url: 'jdbc:postgresql://$KDB_HOST:$KDB_PORT/$KDB_NAME'",
    "    driverClassName: org.postgresql.Driver",
    "    username: '$KDB_USER'",
    "    password: '$KDB_PASSWORD'",
    "kestra:",
    "  repository:",
    "    type: postgres",
    "  queue:",
    "    type: postgres",
    "  storage:",
    "    type: local",
    "    local:",
    "      base-path: /home/kestra/storage",
    "  tasks:",
    "    tmp-dir:",
    "      path: /tmp/kestra-wd/tmp",
    "  url: '$KESTRA_PUBLIC_URL'",
    "\"",
    "exec /app/kestra server standalone",
  ].join("\n");
  app.mounts = [{ name: "storage", mountPath: "/home/kestra", sizeGB: input.disk }];
  return {
    services: [
      { type: "postgres", data: { serviceName: db, version: "17" } },
      { type: "app", data: app },
    ],
  };
}
