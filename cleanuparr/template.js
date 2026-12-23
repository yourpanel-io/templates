// Cleanuparr: Download queue cleanup.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 11011 };
  app.env = [
    "PORT=11011",
    "PUID=1000",
    "PGID=1000",
    "TZ=Etc/UTC",
  ].join("\n");
  app.mounts = [
    { name: "config", mountPath: "/config", sizeGB: 2 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
