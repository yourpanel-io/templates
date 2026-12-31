// Dnote: notebook for the command line.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 3001 };
  app.env = [
    "BaseURL=" + ctx.url(name),
    "DBPath=/data/dnote.db",
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/data", sizeGB: 1 }];
  return { services: [{ type: "app", data: app }] };
}
