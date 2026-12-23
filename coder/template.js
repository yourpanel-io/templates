// Coder: Cloud development environments.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "17" } });
  const app = { serviceName: name, image: input.image, port: 7080 };
  app.env = [
    "CODER_HTTP_ADDRESS=0.0.0.0:7080",
    "CODER_ACCESS_URL=" + ctx.url(name),
    "CODER_PG_CONNECTION_URL=" + ref(db, "url") + "?sslmode=disable",
  ].join("\n");
  services.push({ type: "app", data: app });
  return { services };
}
