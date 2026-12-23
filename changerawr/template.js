// Changerawr: Changelog publishing.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "DATABASE_URL=postgresql://${" + db + ".user}:${" + db + ".password}@${" + db + ".host}:${" + db + ".port}/${" + db + ".database}?schema=public",
    "JWT_ACCESS_SECRET=" + ctx.randomString(64),
    "ANALYTICS_SALT=" + ctx.randomString(48),
    "GITHUB_ENCRYPTION_KEY=" + ctx.randomString(32),
    "NEXT_PUBLIC_APP_URL=" + ctx.url(name),
    "NODE_ENV=production",
    "COOKIE_SECURE=true",
  ].join("\n");
  app.mounts = [
    { name: "uploads", mountPath: "/app/uploads", sizeGB: 2 },
    { name: "generated", mountPath: "/app/public/generated", sizeGB: 1 },
  ];
  return { services: [{ type: "postgres", data: { serviceName: db } }, { type: "app", data: app }] };
}
