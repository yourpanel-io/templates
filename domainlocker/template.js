// Domain Locker: Domain portfolio tracking.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "DL_ENV_TYPE=selfHosted",
    "DL_PG_HOST=" + ref("host"),
    "DL_PG_PORT=" + ref("port"),
    "DL_PG_USER=" + ref("user"),
    "DL_PG_PASSWORD=" + ref("password"),
    "DL_PG_NAME=" + ref("database"),
    "DL_BASE_URL=" + ctx.url(name),
    "DL_AUTH_PASSWORD=" + input.password,
    "DL_API_KEY=" + ctx.randomString(40),
  ].join("\n");
  return {
    services: [
      { type: "postgres", data: { serviceName: db, version: "16" } },
      { type: "app", data: app },
    ],
  };
}
