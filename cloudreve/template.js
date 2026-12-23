// Cloudreve: File storage and sharing.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const cache = name + "-redis";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "17" } });
  services.push({ type: "redis", data: { serviceName: cache, version: "7.4" } });
  const app = { serviceName: name, image: input.image, port: 5212 };
  // Cloudreve reads settings whose names hold a dot, which the panel does not
  // take as variable names, so env(1) sets them when the app starts.
  const settings = [
    "Database.Type=postgres",
    "Database.Host=$DB_HOST",
    "Database.Port=$DB_PORT",
    "Database.User=$DB_USER",
    "Database.Password=$DB_PASSWORD",
    "Database.Name=$DB_NAME",
    "Redis.Server=$REDIS_HOST:$REDIS_PORT",
    "Redis.Password=$REDIS_PASSWORD",
  ];
  app.command = "exec env " + settings.map((s) => '"CR_CONF_' + s + '"').join(" ") + " sh ./entrypoint.sh";
  app.env = [
    "DB_HOST=" + ref(db, "host"),
    "DB_PORT=" + ref(db, "port"),
    "DB_USER=" + ref(db, "user"),
    "DB_PASSWORD=" + ref(db, "password"),
    "DB_NAME=" + ref(db, "database"),
    "REDIS_HOST=" + ref(cache, "host"),
    "REDIS_PORT=" + ref(cache, "port"),
    "REDIS_PASSWORD=" + ref(cache, "password"),
    "CR_SETTING_DEFAULT_siteURL=" + ctx.url(name),
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/cloudreve/data", sizeGB: 10 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
