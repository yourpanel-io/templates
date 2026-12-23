// DokuWiki: Wiki without a database.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.mounts = [{ name: "storage", mountPath: "/storage", sizeGB: 3 }];
  return { services: [{ type: "app", data: app }] };
}
