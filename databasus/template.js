// Databasus: Database backups.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 4005 };
  app.mounts = [{ name: "data", mountPath: "/databasus-data", sizeGB: 10 }];
  return { services: [{ type: "app", data: app }] };
}
