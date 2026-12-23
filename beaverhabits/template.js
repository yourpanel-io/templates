// Beaver Habits: Habit tracker.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "HABITS_STORAGE=USER_DISK",
    "MAX_USER_COUNT=1",
    "APP_URL=" + ctx.url(name),
    "JWT_SECRET=" + ctx.randomString(48),
    "NICEGUI_STORAGE_SECRET=" + ctx.randomString(48),
    "RESET_PASSWORD_TOKEN_SECRET=" + ctx.randomString(48),
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/app/.user", sizeGB: 1 },
  ];
  return { services: [{ type: "app", data: app }] };
}
