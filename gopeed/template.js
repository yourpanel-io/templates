// Gopeed: Download manager.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 9999 };
  app.env = [
    "GOPEED_USERNAME=" + input.username,
    "GOPEED_PASSWORD=" + input.password,
  ].join("\n");
  app.mounts = [
    { name: "downloads", mountPath: "/app/Downloads", sizeGB: input.disk },
    { name: "storage", mountPath: "/app/storage", sizeGB: 1 },
  ];
  return { services: [{ type: "app", data: app }] };
}
