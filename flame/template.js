// Flame: start page for your server.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 5005 };
  app.env = ["PASSWORD=" + input.password].join("\n");
  app.mounts = [{ name: "data", mountPath: "/app/data", sizeGB: 1 }];
  return { services: [{ type: "app", data: app }] };
}
