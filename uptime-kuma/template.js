// Uptime Kuma: Status pages and uptime checks.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const app = { serviceName: name, image: input.image, port: 3001 };
  app.mounts = [{ name: "data", mountPath: "/app/data", sizeGB: 2 }];
  services.push({ type: "app", data: app });
  return { services };
}
