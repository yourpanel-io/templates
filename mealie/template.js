// Mealie: recipes and meal planning.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 9000 };
  app.env = [
    "BASE_URL=" + ctx.url(name),
    "ALLOW_SIGNUP=false",
    "TZ=UTC",
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/app/data", sizeGB: 2 }];
  return { services: [{ type: "app", data: app }] };
}
