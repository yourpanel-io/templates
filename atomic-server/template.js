// Atomic Server: Database, documents and tables.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "ATOMIC_DOMAIN=" + ctx.domain(name),
    "ATOMIC_SERVER_URL=" + ctx.url(name),
    "ATOMIC_PORT=80",
  ].join("\n");
  app.mounts = [
    { name: "storage", mountPath: "/atomic-storage", sizeGB: 5 },
  ];
  return { services: [{ type: "app", data: app }] };
}
