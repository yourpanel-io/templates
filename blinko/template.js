// Blinko: Notes and quick ideas.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const app = { serviceName: name, image: input.image, port: 1111 };
  app.env = [
    "NODE_ENV=production",
    "DATABASE_URL=${" + db + ".url}",
    "NEXTAUTH_SECRET=" + ctx.randomString(48),
    "NEXTAUTH_URL=" + ctx.url(name),
    "NEXT_PUBLIC_BASE_URL=" + ctx.url(name),
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/app/.blinko", sizeGB: 5 }];
  return {
    services: [
      { type: "postgres", data: { serviceName: db, version: "16" } },
      { type: "app", data: app },
    ],
  };
}
