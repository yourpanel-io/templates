// FreshRSS: Feed reader.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const app = { serviceName: name, image: input.image, port: 80 };
  app.mounts = [{ name: "data", mountPath: "/var/www/FreshRSS/data", sizeGB: 2 }, { name: "extensions", mountPath: "/var/www/FreshRSS/extensions", sizeGB: 1 }];
  services.push({ type: "app", data: app });
  return { services };
}
