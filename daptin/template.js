// Daptin: Backend with a data API.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "DAPTIN_PORT=:8080",
    "DAPTIN_RUNTIME=release",
    "DAPTIN_DB_TYPE=postgres",
    "DAPTIN_DB_CONNECTION_STRING=host=" + ref("host") + " port=" + ref("port") + " user=" + ref("user") + " password=" + ref("password") + " dbname=" + ref("database") + " sslmode=disable",
    "DAPTIN_LOCAL_STORAGE_PATH=/var/lib/daptin/storage",
    "DAPTIN_CACHE_FOLDER=/var/cache/daptin",
    "DAPTIN_DISABLE_SMTP=true",
    "TZ=UTC",
  ].join("\n");
  app.mounts = [{ name: "storage", mountPath: "/var/lib/daptin/storage", sizeGB: 2 }];
  return {
    services: [
      { type: "postgres", data: { serviceName: db, version: "17" } },
      { type: "app", data: app },
    ],
  };
}
