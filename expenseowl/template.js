// ExpenseOwl: Simple expense and income tracker.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.mounts = [
    { name: "config", mountPath: "/config", sizeGB: 1 },
    { name: "data", mountPath: "/data", sizeGB: 1 },
  ];
  return { services: [{ type: "app", data: app }] };
}
