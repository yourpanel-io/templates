// Bugsink: Error tracking.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const app = { serviceName: name, image: input.image, port: 8000 };
  app.env = [
    "SECRET_KEY=" + ctx.randomString(64),
    "CREATE_SUPERUSER=" + input.adminEmail + ":" + input.adminPassword,
    "BASE_URL=" + ctx.url(name),
    "BEHIND_HTTPS_PROXY=true",
    "DATABASE_URL=mysql://${" + db + ".user}:${" + db + ".password}@${" + db + ".host}:${" + db + ".port}/${" + db + ".database}",
  ].join("\n");
  return { services: [{ type: "mysql", data: { serviceName: db, version: "8.4" } }, { type: "app", data: app }] };
}
