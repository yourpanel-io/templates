// Dashy: Home page dashboard.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "NODE_ENV=production",
    "BASIC_AUTH_USERNAME=" + input.username,
    "BASIC_AUTH_PASSWORD=" + (input.password || ctx.randomPassword()),
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/app/user-data", sizeGB: 1 }];
  return { services: [{ type: "app", data: app }] };
}
