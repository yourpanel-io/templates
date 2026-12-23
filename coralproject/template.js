// Coral: Commenting platform for websites.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const redis = name + "-redis";
  const app = { serviceName: name, image: input.image, port: 5000 };
  app.env = [
    "MONGODB_URI=${" + db + ".url}",
    "REDIS_URI=${" + redis + ".url}",
    "SIGNING_SECRET=" + ctx.randomString(64),
    "TRUST_PROXY=1",
  ].join("\n");
  return {
    services: [
      { type: "mongo", data: { serviceName: db, version: "8.0" } },
      { type: "redis", data: { serviceName: redis, version: "7.4" } },
      { type: "app", data: app },
    ],
  };
}
