// Aurral: Music discovery and library.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 3001 };
  app.env = [
    "TZ=UTC",
  ].join("\n");
  app.command = "chown 1001:1001 /data; exec tini -s -- docker-entrypoint.sh node --max-semi-space-size=4 --optimize-for-size backend/dist/server.mjs";
  app.mounts = [
    { name: "config", mountPath: "/config", sizeGB: 2 },
    { name: "data", mountPath: "/data", sizeGB: 20 },
  ];
  return { services: [{ type: "app", data: app }] };
}
