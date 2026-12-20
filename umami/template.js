// Umami: Privacy-friendly web analytics.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const dbData = { serviceName: db };
  services.push({ type: "postgres", data: dbData });
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "DATABASE_URL=" + ref("url"),
    "APP_SECRET=" + ctx.randomString(40),
  ].join("\n");
  services.push({ type: "app", data: app });
  return { services };
}
