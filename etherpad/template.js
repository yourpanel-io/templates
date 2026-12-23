// Etherpad: Collaborative text editor.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const app = { serviceName: name, image: input.image, port: 9001 };
  app.env = [
    "NODE_ENV=production",
    "DB_TYPE=postgres",
    "DB_HOST=" + ref("host"),
    "DB_PORT=" + ref("port"),
    "DB_NAME=" + ref("database"),
    "DB_USER=" + ref("user"),
    "DB_PASS=" + ref("password"),
    "REQUIRE_AUTHENTICATION=true",
    "ADMIN_PASSWORD=" + input.adminPassword,
    "USER_PASSWORD=" + input.userPassword,
    "TRUST_PROXY=true",
  ].join("\n");
  app.mounts = [
    { name: "var", mountPath: "/opt/etherpad-lite/var", sizeGB: 1 },
    { name: "plugins", mountPath: "/opt/etherpad-lite/src/plugin_packages", sizeGB: 1 },
  ];
  return {
    services: [
      { type: "postgres", data: { serviceName: db, version: "17" } },
      { type: "app", data: app },
    ],
  };
}
