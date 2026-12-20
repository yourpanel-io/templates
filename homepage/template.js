// Homepage: Start page for your services.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "HOMEPAGE_ALLOWED_HOSTS=" + domain,
  ].join("\n");
  app.mounts = [{ name: "config", mountPath: "/app/config", sizeGB: 1 }];
  services.push({ type: "app", data: app });
  return { services };
}
