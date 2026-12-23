// Beszel: Server monitoring.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 8090 };
  app.env = [
    "APP_URL=" + ctx.url(name),
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/beszel_data", sizeGB: 2 },
  ];
  return { services: [{ type: "app", data: app }] };
}
