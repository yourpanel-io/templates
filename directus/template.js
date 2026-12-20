// Directus: Headless CMS and API over SQL.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const dbData = { serviceName: db };
  services.push({ type: "postgres", data: dbData });
  const app = { serviceName: name, image: input.image, port: 8055 };
  app.env = [
    "SECRET=" + ctx.randomString(40),
    "DB_CLIENT=pg",
    "DB_HOST=" + ref("host"),
    "DB_PORT=" + ref("port"),
    "DB_DATABASE=" + ref("database"),
    "DB_USER=" + ref("user"),
    "DB_PASSWORD=" + ref("password"),
    "ADMIN_EMAIL=" + input.adminEmail,
    "ADMIN_PASSWORD=" + input.adminPassword,
    "PUBLIC_URL=https://" + domain,
  ].join("\n");
  app.mounts = [{ name: "uploads", mountPath: "/directus/uploads", sizeGB: 5, shared: true }];
  services.push({ type: "app", data: app });
  return { services };
}
