// pgAdmin: Administration for Postgres.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  // The image listens on 8080 when it runs without root's powers, as it does here; said outright so that it does not depend on the image noticing.
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "PGADMIN_DEFAULT_EMAIL=" + input.adminEmail,
    "PGADMIN_DEFAULT_PASSWORD=" + input.adminPassword,
    "PGADMIN_LISTEN_PORT=8080",
    "PGADMIN_CONFIG_PROXY_X_FOR_COUNT=1",
    "PGADMIN_CONFIG_PROXY_X_PROTO_COUNT=1",
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/var/lib/pgadmin", sizeGB: 1 }];
  services.push({ type: "app", data: app });
  return { services };
}
