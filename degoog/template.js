// degoog: Search aggregator.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 4444 };
  app.env = [
    "DEGOOG_SETTINGS_PASSWORDS=" + (input.password || ctx.randomPassword()),
    "DEGOOG_BASE_URL=" + ctx.url(name),
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/app/data", sizeGB: 1 }];
  return { services: [{ type: "app", data: app }] };
}
