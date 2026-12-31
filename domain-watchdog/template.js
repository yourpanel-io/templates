// Domain Watchdog: Domain expiry and registration tracker.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const redis = name + "-redis";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "16" } });
  services.push({ type: "redis", data: { serviceName: redis, version: "7.4" } });
  const databaseUrl = "postgresql://" + ref(db, "user") + ":" + ref(db, "password") + "@" + ref(db, "host") + ":" +
    ref(db, "port") + "/" + ref(db, "database") + "?serverVersion=16&charset=utf8";
  const redisUrl = ref(redis, "url");
  const shared = [
    "APP_ENV=prod",
    "APP_SECRET=" + ctx.randomString(32),
    "JWT_PASSPHRASE=" + ctx.randomString(48),
    "DATABASE_URL=" + databaseUrl,
    "LOCK_DSN=" + redisUrl,
    "MESSENGER_ASYNC_TRANSPORT_DSN=" + redisUrl + "/messages",
    "MESSENGER_RDAP_LOW_TRANSPORT_DSN=" + redisUrl + "/messages-rdap-low",
    "MESSENGER_RDAP_HIGH_TRANSPORT_DSN=" + redisUrl + "/messages-rdap-high",
    "HTTP_SECURE_COOKIE=true",
    "REGISTRATION_ENABLED=true",
    "REGISTRATION_VERIFY_EMAIL=false",
    "MAILER_DSN=null://null",
  ];
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = shared.concat(["SERVER_NAME=:80"]).join("\n");
  app.mounts = [{ name: "jwt", mountPath: "/app/config/jwt", sizeGB: 1 }];
  services.push({ type: "app", data: app });
  const worker = { serviceName: name + "-worker", image: input.image };
  worker.env = shared.concat(["MESSENGER_CONSUMER_NAME=worker"]).join("\n");
  worker.command = "exec docker-entrypoint php /app/bin/console messenger:consume --all --time-limit=3600 -vv";
  services.push({ type: "app", data: worker });
  return { services };
}
