// Gokapi: file sharing with expiring links.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 53842 };
  app.env = [
    "GOKAPI_PORT=53842",
    "GOKAPI_DATA_DIR=/app/data",
    "GOKAPI_CONFIG_DIR=/app/config",
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/app/data", sizeGB: 10 },
    { name: "config", mountPath: "/app/config", sizeGB: 1 },
  ];
  return { services: [{ type: "app", data: app }] };
}
