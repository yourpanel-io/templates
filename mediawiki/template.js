// MediaWiki: The wiki software behind Wikipedia.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const app = { serviceName: name, image: input.image, port: 80 };
  app.mounts = [{ name: "images", mountPath: "/var/www/html/images", sizeGB: 5 }];
  services.push({ type: "app", data: app });
  return { services };
}
