// Argus: New release notifications.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "ARGUS_AUTH_ENABLED=true",
    "ARGUS_AUTH_LOCAL_ENABLED=true",
  ].join("\n");
  app.command = "[ -f /app/data/config.yml ] || cp /app/config.yml /app/data/config.yml; chown 911:911 /app/data /app/data/config.yml; /entrypoint.sh -config.file /app/data/config.yml -auth.create-admin admin || true; exec /entrypoint.sh -config.file /app/data/config.yml";
  app.mounts = [
    { name: "data", mountPath: "/app/data", sizeGB: 1 },
  ];
  return { services: [{ type: "app", data: app }] };
}
