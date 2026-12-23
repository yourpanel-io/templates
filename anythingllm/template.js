// AnythingLLM: Chat with your documents.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 3001 };
  app.env = [
    "STORAGE_DIR=/app/server/storage",
    "SERVER_PORT=3001",
    "AUTH_TOKEN=" + input.password,
    "JWT_SECRET=" + ctx.randomString(48),
    "SIG_KEY=" + ctx.randomString(48),
    "SIG_SALT=" + ctx.randomString(48),
  ].join("\n");
  app.command = "touch /app/server/storage/.env && ln -sfn /app/server/storage/.env /app/server/.env && exec /bin/bash /usr/local/bin/docker-entrypoint.sh";
  app.mounts = [
    { name: "storage", mountPath: "/app/server/storage", sizeGB: 10 },
  ];
  return { services: [{ type: "app", data: app }] };
}
