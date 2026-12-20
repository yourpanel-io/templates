// linkding: Bookmark manager.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const app = { serviceName: name, image: input.image, port: 9090 };
  app.env = [
    "LD_SUPERUSER_NAME=" + input.adminUser,
    "LD_SUPERUSER_PASSWORD=" + input.adminPassword,
    "LD_CSRF_TRUSTED_ORIGINS=https://" + domain,
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/etc/linkding/data", sizeGB: 1 }];
  services.push({ type: "app", data: app });
  return { services };
}
