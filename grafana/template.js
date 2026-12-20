// Grafana: Charts and dashboards.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "GF_SECURITY_ADMIN_USER=" + input.adminUser,
    "GF_SECURITY_ADMIN_PASSWORD=" + input.adminPassword,
    "GF_SERVER_ROOT_URL=https://" + domain,
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/var/lib/grafana", sizeGB: 2 }];
  services.push({ type: "app", data: app });
  return { services };
}
