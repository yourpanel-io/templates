// BrickTracker: LEGO collection tracker.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 3333 };
  app.env = [
    "BK_AUTHENTICATION_PASSWORD=" + input.password,
    "BK_AUTHENTICATION_KEY=" + ctx.randomString(64),
    "BK_DOMAIN_NAME=" + ctx.url(name),
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/app/data", sizeGB: 5 },
  ];
  return { services: [{ type: "app", data: app }] };
}
