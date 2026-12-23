// Checkmate: Uptime and server monitoring.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const services = [];
  services.push({ type: "mongo", data: { serviceName: db, version: "8.0" } });
  const app = { serviceName: name, image: input.image, port: 52345 };
  app.env = [
    "DB_CONNECTION_STRING=" + ref(db, "url"),
    "CLIENT_HOST=" + ctx.url(name),
    "JWT_SECRET=" + ctx.randomString(64),
    "ENCRYPTION_KEY=" + ctx.randomString(43) + "=",
  ].join("\n");
  services.push({ type: "app", data: app });
  return { services };
}
