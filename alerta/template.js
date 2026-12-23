// Alerta: alert console.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "17" } });
  const app = { serviceName: name, image: input.image, port: 8080 };
  const env = [
    "DATABASE_URL=" + ref(db, "url"),
    "SECRET_KEY=" + ctx.randomString(48),
    "AUTH_REQUIRED=True",
    "ADMIN_USERS=" + input.adminEmail,
    "ADMIN_PASSWORD=" + input.adminPassword,
    "ADMIN_KEY=" + ctx.randomString(40),
    "CORS_ORIGINS=" + ctx.url(name),
  ];
  app.env = env.join("\n");
  services.push({ type: "app", data: app });
  return { services };
}
