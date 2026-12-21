// Actual Budget: personal budgeting.
export function generate(input, ctx) {
  const app = { serviceName: input.serviceName, image: input.image, port: 5006 };
  app.mounts = [{ name: "data", mountPath: "/data", sizeGB: 2 }];
  return { services: [{ type: "app", data: app }] };
}
