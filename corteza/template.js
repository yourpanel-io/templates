// Corteza: low-code platform.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "16" } });
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "DB_DSN=postgres://" + ref("user") + ":" + ref("password") + "@" + ref("host") + ":" + ref("port") + "/" + ref("database") + "?sslmode=disable",
    "DOMAIN=" + ctx.domain(name),
    "HTTP_WEBAPP_ENABLED=true",
    "HTTP_SSL_TERMINATED=true",
    "AUTH_JWT_SECRET=" + ctx.randomString(64),
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/data", sizeGB: 5 }];
  services.push({ type: "app", data: app });
  return { services };
}
