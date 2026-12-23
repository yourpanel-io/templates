// AzuraCast: Web radio station management.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "APPLICATION_ENV=production",
    "MYSQL_HOST=" + ref("host"),
    "MYSQL_PORT=" + ref("port"),
    "MYSQL_USER=" + ref("user"),
    "MYSQL_PASSWORD=" + ref("password"),
    "MYSQL_DATABASE=" + ref("database"),
    "ENABLE_WEB_UPDATER=false",
  ].join("\n");
  app.mounts = [
    { name: "stations", mountPath: "/var/azuracast/stations", sizeGB: input.disk },
    { name: "backups", mountPath: "/var/azuracast/backups", sizeGB: 10 },
    { name: "uploads", mountPath: "/var/azuracast/storage/uploads", sizeGB: 2 },
    { name: "shoutcast", mountPath: "/var/azuracast/storage/shoutcast2", sizeGB: 1 },
    { name: "stereo-tool", mountPath: "/var/azuracast/storage/stereo_tool", sizeGB: 1 },
    { name: "rsas", mountPath: "/var/azuracast/storage/rsas", sizeGB: 1 },
    { name: "geoip", mountPath: "/var/azuracast/storage/geoip", sizeGB: 1 },
    { name: "sftpgo", mountPath: "/var/azuracast/storage/sftpgo", sizeGB: 1 },
    { name: "acme", mountPath: "/var/azuracast/storage/acme", sizeGB: 1 },
  ];
  return {
    services: [
      { type: "mariadb", data: { serviceName: db, version: "11.4" } },
      { type: "app", data: app },
    ],
  };
}
