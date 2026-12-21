// Flowise: build AI agents visually.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const services = [{ type: "postgres", data: { serviceName: db } }];
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "PORT=3000",
    "DATABASE_TYPE=postgres",
    "DATABASE_HOST=" + ref("host"),
    "DATABASE_PORT=" + ref("port"),
    "DATABASE_USER=" + ref("user"),
    "DATABASE_PASSWORD=" + ref("password"),
    "DATABASE_NAME=" + ref("database"),
    "SECRETKEY_PATH=/root/.flowise",
    "APP_URL=" + ctx.url(name),
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/root/.flowise", sizeGB: 2 }];
  services.push({ type: "app", data: app });
  return { services };
}
