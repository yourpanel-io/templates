// Gogs: Simple self-hosted Git service.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  services.push({ type: "postgres", data: { serviceName: db } });
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "DB_HOST=" + ref("host"),
    "DB_PORT=" + ref("port"),
    "DB_NAME=" + ref("database"),
    "DB_USER=" + ref("user"),
    "DB_PASSWORD=" + ref("password"),
    "GOGS_DOMAIN=" + domain,
    "GOGS_SECRET_KEY=" + ctx.randomString(40),
    "SOCAT_LINK=false",
  ].join("\n");
  // Gogs reads its settings from app.ini; write it from the environment at every start.
  const ini = [
    "BRAND_NAME = Gogs",
    "RUN_USER = git",
    "RUN_MODE = prod",
    "[database]",
    "TYPE = postgres",
    "HOST = $DB_HOST:$DB_PORT",
    "NAME = $DB_NAME",
    "USER = $DB_USER",
    "PASSWORD = $DB_PASSWORD",
    "SSL_MODE = disable",
    "[repository]",
    "ROOT = /data/git/gogs-repositories",
    "[server]",
    "DOMAIN = $GOGS_DOMAIN",
    "HTTP_PORT = 3000",
    "EXTERNAL_URL = https://$GOGS_DOMAIN/",
    "DISABLE_SSH = true",
    "APP_DATA_PATH = /data/gogs/data",
    "[security]",
    "INSTALL_LOCK = true",
    "SECRET_KEY = $GOGS_SECRET_KEY",
    "[session]",
    "PROVIDER = file",
    "[log]",
    "MODE = console",
    "LEVEL = Info",
    "ROOT_PATH = /data/gogs/log",
  ];
  app.command = "mkdir -p /data/gogs/conf && cat > /data/gogs/conf/app.ini <<EOF\n" + ini.join("\n") +
    "\nEOF\nchown -R git:git /data/gogs/conf; exec /app/gogs/docker/start.sh /usr/bin/s6-svscan /app/gogs/docker/s6/";
  app.mounts = [{ name: "data", mountPath: "/data", sizeGB: 5 }];
  services.push({ type: "app", data: app });
  return { services };
}
