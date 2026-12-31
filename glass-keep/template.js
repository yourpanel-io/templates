// Glass Keep: Notes in the style of Keep.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "NODE_ENV=production",
    "API_PORT=8080",
    "JWT_SECRET=" + ctx.randomString(48),
    "DB_FILE=/app/data/notes.db",
    "INITIAL_ADMIN_USERNAME=" + input.adminUser,
    "INITIAL_ADMIN_PASSWORD=" + input.adminPassword,
    "ALLOW_REGISTRATION=false",
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/app/data", sizeGB: 3 }];
  return { services: [{ type: "app", data: app }] };
}
