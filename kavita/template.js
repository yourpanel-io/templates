// Kavita: Reading server for books, comics and manga.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 5000 };
  app.env = ["TZ=" + input.timezone].join("\n");
  app.mounts = [
    { name: "config", mountPath: "/kavita/config", sizeGB: 2 },
    { name: "library", mountPath: "/library", sizeGB: input.disk },
  ];
  return { services: [{ type: "app", data: app }] };
}
