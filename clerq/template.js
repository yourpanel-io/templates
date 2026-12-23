// Clerq: Invoicing and time tracking.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "17" } });
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "DATABASE_URL=" + ref(db, "url"),
    "BETTER_AUTH_SECRET=" + ctx.randomString(44),
    "BETTER_AUTH_URL=" + ctx.url(name),
  ].join("\n");
  services.push({ type: "app", data: app });
  return { services };
}
