// Langflow: Visual builder for AI agents and flows.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "16" } });
  const app = { serviceName: name, image: input.image, port: 7860 };
  app.env = [
    "LANGFLOW_HOST=0.0.0.0",
    "LANGFLOW_PORT=7860",
    // SQLAlchemy wants the postgresql:// scheme.
    "LANGFLOW_DATABASE_URL=postgresql://" + ref("user") + ":" + ref("password") + "@" + ref("host") + ":" + ref("port") + "/" + ref("database"),
    "LANGFLOW_CONFIG_DIR=/app/langflow",
    "LANGFLOW_AUTO_LOGIN=False",
    "LANGFLOW_SUPERUSER=" + input.adminUser,
    "LANGFLOW_SUPERUSER_PASSWORD=" + input.adminPassword,
    "LANGFLOW_SECRET_KEY=" + ctx.randomString(48),
    "LANGFLOW_NEW_USER_IS_ACTIVE=False",
    "DO_NOT_TRACK=True",
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/app/langflow", sizeGB: 5 }];
  services.push({ type: "app", data: app });
  return { services };
}
