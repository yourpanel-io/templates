// Miniflux: Minimalist feed reader.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const dbData = { serviceName: db };
  services.push({ type: "postgres", data: dbData });
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "DATABASE_URL=" + ref("url") + "?sslmode=disable",
    "RUN_MIGRATIONS=1",
    "CREATE_ADMIN=1",
    "ADMIN_USERNAME=" + input.adminUser,
    "ADMIN_PASSWORD=" + input.adminPassword,
    "BASE_URL=https://" + domain + "/",
  ].join("\n");
  services.push({ type: "app", data: app });
  return { services };
}
