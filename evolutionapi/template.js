// Evolution API: Messaging integration API.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const cache = name + "-redis";
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "SERVER_URL=" + ctx.url(name),
    "AUTHENTICATION_API_KEY=" + ctx.randomString(32),
    "DATABASE_PROVIDER=postgresql",
    "DATABASE_CONNECTION_URI=${" + db + ".url}",
    "DATABASE_CONNECTION_CLIENT_NAME=evolution",
    "CACHE_REDIS_ENABLED=true",
    "CACHE_REDIS_URI=${" + cache + ".url}",
    "CACHE_REDIS_PREFIX_KEY=evolution",
    "CACHE_LOCAL_ENABLED=false",
  ].join("\n");
  app.mounts = [{ name: "instances", mountPath: "/evolution/instances", sizeGB: 2 }];
  return {
    services: [
      { type: "postgres", data: { serviceName: db } },
      { type: "redis", data: { serviceName: cache } },
      { type: "app", data: app },
    ],
  };
}
