// Dolibarr: ERP and CRM.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "DOLI_DB_HOST=" + ref("host"),
    "DOLI_DB_HOST_PORT=" + ref("port"),
    "DOLI_DB_NAME=" + ref("database"),
    "DOLI_DB_USER=" + ref("user"),
    "DOLI_DB_PASSWORD=" + ref("password"),
    "DOLI_URL_ROOT=" + ctx.url(name),
    "DOLI_ADMIN_LOGIN=" + input.adminUser,
    "DOLI_ADMIN_PASSWORD=" + input.adminPassword,
    "DOLI_INSTANCE_UNIQUE_ID=" + ctx.randomString(40),
    "DOLI_INSTALL_AUTO=1",
  ].join("\n");
  app.mounts = [
    { name: "documents", mountPath: "/var/www/documents", sizeGB: 3 },
    { name: "custom", mountPath: "/var/www/html/custom", sizeGB: 1 },
  ];
  return {
    services: [
      { type: "mariadb", data: { serviceName: db } },
      { type: "app", data: app },
    ],
  };
}
