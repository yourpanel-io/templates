// Apprise API: Notification gateway.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 8000 };
  app.env = [
    "APPRISE_STATEFUL_MODE=simple",
    "APPRISE_WORKER_COUNT=1",
    "APPRISE_AUTH_REQUIRED=yes",
    "APPRISE_USER=admin",
    "APPRISE_PASSWORD=" + input.password,
    "SECRET_KEY=" + ctx.randomString(48),
  ].join("\n");
  app.mounts = [
    { name: "config", mountPath: "/config", sizeGB: 1 },
    { name: "attach", mountPath: "/attach", sizeGB: 1 },
  ];
  return { services: [{ type: "app", data: app }] };
}
