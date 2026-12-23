// Black Candy: Music streaming server.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "SECRET_KEY_BASE=" + ctx.randomString(64),
    "MEDIA_PATH=/media_data",
  ].join("\n");
  app.mounts = [
    { name: "storage", mountPath: "/rails/storage", sizeGB: 2 },
    { name: "media", mountPath: "/media_data", sizeGB: 10 },
  ];
  return { services: [{ type: "app", data: app }] };
}
