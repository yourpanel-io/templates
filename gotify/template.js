// Gotify: Push notifications server.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "GOTIFY_DEFAULTUSER_NAME=" + input.adminUser,
    "GOTIFY_DEFAULTUSER_PASS=" + input.adminPassword,
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/app/data", sizeGB: 1 }];
  services.push({ type: "app", data: app });
  return { services };
}
