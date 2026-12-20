// changedetection.io: Watch web pages for changes.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const app = { serviceName: name, image: input.image, port: 5000 };
  app.env = [
    "BASE_URL=https://" + domain,
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/datastore", sizeGB: 2 }];
  services.push({ type: "app", data: app });
  return { services };
}
