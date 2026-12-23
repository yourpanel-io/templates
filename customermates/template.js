// Customermates: CRM for small teams.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const app = { serviceName: name, image: input.image, port: 4000 };
  app.env = [
    "APP_MODE=self-hosted",
    "DATABASE_URL=${" + db + ".url}",
    "BASE_URL=" + ctx.url(name),
    "BETTER_AUTH_SECRET=" + ctx.randomString(64),
    "TRUSTED_PROXY_HOPS=1",
  ].join("\n");
  return {
    services: [
      { type: "postgres", data: { serviceName: db, version: "16" } },
      { type: "app", data: app },
    ],
  };
}
