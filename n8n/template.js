// n8n: Workflow automation for teams.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const dbData = { serviceName: db };
  services.push({ type: "postgres", data: dbData });
  const app = { serviceName: name, image: input.image, port: 5678 };
  app.env = [
    "DB_TYPE=postgresdb",
    "DB_POSTGRESDB_HOST=" + ref("host"),
    "DB_POSTGRESDB_PORT=" + ref("port"),
    "DB_POSTGRESDB_DATABASE=" + ref("database"),
    "DB_POSTGRESDB_USER=" + ref("user"),
    "DB_POSTGRESDB_PASSWORD=" + ref("password"),
    "N8N_ENCRYPTION_KEY=" + ctx.randomString(40),
    "N8N_HOST=" + domain,
    "N8N_PORT=5678",
    "N8N_PROTOCOL=https",
    "N8N_PROXY_HOPS=1",
    "WEBHOOK_URL=https://" + domain + "/",
    "N8N_EDITOR_BASE_URL=https://" + domain + "/",
    "GENERIC_TIMEZONE=" + input.timezone,
    "TZ=" + input.timezone,
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/home/node/.n8n", sizeGB: 2 }];
  services.push({ type: "app", data: app });
  return { services };
}
