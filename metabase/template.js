// Metabase: Dashboards over your databases.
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
    "MB_DB_TYPE=postgres",
    "MB_DB_HOST=" + ref("host"),
    "MB_DB_PORT=" + ref("port"),
    "MB_DB_DBNAME=" + ref("database"),
    "MB_DB_USER=" + ref("user"),
    "MB_DB_PASS=" + ref("password"),
    "MB_SITE_URL=https://" + domain,
    "JAVA_OPTS=-Xmx1g",
  ].join("\n");
  services.push({ type: "app", data: app });
  return { services };
}
