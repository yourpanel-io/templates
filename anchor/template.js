// Anchor: notes.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "18" } });
  const app = { serviceName: name, image: input.image, port: 3000 };
  const env = [
    "APP_URL=" + ctx.url(name),
    "JWT_SECRET=" + ctx.randomString(48),
    "PG_HOST=" + ref(db, "host"),
    "PG_PORT=" + ref(db, "port"),
    "PG_USER=" + ref(db, "user"),
    "PG_PASSWORD=" + ref(db, "password"),
    "PG_DATABASE=" + ref(db, "database"),
  ];
  app.env = env.join("\n");
  app.mounts = [
    { name: "data", mountPath: "/data", sizeGB: 2 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
