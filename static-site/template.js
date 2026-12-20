// Static site: A web server for your own files.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const app = { serviceName: name, image: input.image, port: 80 };
  app.mounts = [{ name: "site", mountPath: "/usr/share/nginx/html", sizeGB: 1, shared: true }];
  services.push({ type: "app", data: app });
  return { services };
}
