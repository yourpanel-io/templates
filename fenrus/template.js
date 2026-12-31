// Fenrus: Home page for your services.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = ["TZ=" + input.timezone].join("\n");
  app.mounts = [{ name: "data", mountPath: "/app/data", sizeGB: 1 }];
  return { services: [{ type: "app", data: app }] };
}
