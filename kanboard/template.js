// Kanboard: Kanban project management.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const app = { serviceName: name, image: input.image, port: 80 };
  app.mounts = [{ name: "data", mountPath: "/var/www/app/data", sizeGB: 2 }, { name: "plugins", mountPath: "/var/www/app/plugins", sizeGB: 1 }];
  services.push({ type: "app", data: app });
  return { services };
}
