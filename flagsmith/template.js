// Flagsmith: Feature flags and remote config.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  services.push({ type: "postgres", data: { serviceName: db } });
  const app = { serviceName: name, image: input.image, port: 8000 };
  app.env = [
    "DATABASE_URL=" + ref("url"),
    "USE_POSTGRES_FOR_ANALYTICS=true",
    "ENVIRONMENT=production",
    "DJANGO_ALLOWED_HOSTS=*",
    "DJANGO_SECRET_KEY=" + ctx.randomString(50),
    "WAREHOUSE_CREDENTIALS_SECRET=" + ctx.randomString(50),
    "FLAGSMITH_DOMAIN=" + ctx.domain(name),
    "FLAGSMITH_FRONTEND_URL=" + ctx.url(name),
    "TASK_RUN_METHOD=SEPARATE_THREAD",
  ].join("\n");
  services.push({ type: "app", data: app });
  return { services };
}
