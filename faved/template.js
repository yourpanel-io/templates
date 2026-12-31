// Faved: Bookmark manager with nested tags.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 80 };
  app.mounts = [{ name: "storage", mountPath: "/var/www/html/storage", sizeGB: 2 }];
  return { services: [{ type: "app", data: app }] };
}
