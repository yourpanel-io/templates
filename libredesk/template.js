// Libredesk: Customer support helpdesk.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const redis = name + "-redis";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "17" } });
  services.push({ type: "redis", data: { serviceName: redis, version: "7.4" } });
  const app = { serviceName: name, image: input.image, port: 9000 };
  app.env = [
    "LIBREDESK_APP__ENV=prod",
    "LIBREDESK_APP__LOG_LEVEL=info",
    "LIBREDESK_APP__ENCRYPTION_KEY=" + ctx.randomString(32),
    "LIBREDESK_APP__SERVER__ADDRESS=0.0.0.0:9000",
    "LIBREDESK_APP__SERVER__CLIENT_IP_HEADER=X-Real-IP",
    "LIBREDESK_DB__HOST=" + ref(db, "host"),
    "LIBREDESK_DB__PORT=" + ref(db, "port"),
    "LIBREDESK_DB__USER=" + ref(db, "user"),
    "LIBREDESK_DB__PASSWORD=" + ref(db, "password"),
    "LIBREDESK_DB__DATABASE=" + ref(db, "database"),
    "LIBREDESK_DB__SSL_MODE=disable",
    "LIBREDESK_REDIS__URL=" + ref(redis, "url"),
    "LIBREDESK_UPLOAD__PROVIDER=fs",
    "LIBREDESK_UPLOAD__FS__UPLOAD_PATH=/libredesk/uploads",
    // The password rules ask for upper and lower case, a digit and a sign.
    "LIBREDESK_SYSTEM_USER_PASSWORD=Ld-" + ctx.randomString(24) + "-9x",
  ].join("\n");
  app.command = "./libredesk --install --idempotent-install --yes && ./libredesk --upgrade --yes && exec ./libredesk";
  app.mounts = [{ name: "uploads", mountPath: "/libredesk/uploads", sizeGB: 5 }];
  services.push({ type: "app", data: app });
  return { services };
}
