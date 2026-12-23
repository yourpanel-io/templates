// Endurain: Fitness activity tracking.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "ENDURAIN_HOST=" + ctx.url(name),
    "DB_HOST=" + ref("host"),
    "DB_PORT=" + ref("port"),
    "DB_USER=" + ref("user"),
    "DB_PASSWORD=" + ref("password"),
    "DB_DATABASE=" + ref("database"),
    "SECRET_KEY=" + ctx.randomString(64),
    // A URL-safe base64 key of 32 bytes.
    "FERNET_KEY=" + ctx.randomString(42) + "A=",
    "BEHIND_PROXY=true",
    "TRUSTED_PROXIES=10.42.0.0/16",
    "TZ=UTC",
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/app/backend/data", sizeGB: 10 },
    { name: "logs", mountPath: "/app/backend/logs", sizeGB: 1 },
  ];
  return {
    services: [
      { type: "postgres", data: { serviceName: db, version: "18" } },
      { type: "app", data: app },
    ],
  };
}
