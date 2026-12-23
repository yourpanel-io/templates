// authentik: Identity provider and single sign-on.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const shared = [
    "AUTHENTIK_SECRET_KEY=" + ctx.randomString(64),
    "AUTHENTIK_POSTGRESQL__HOST=" + ref(db, "host"),
    "AUTHENTIK_POSTGRESQL__PORT=" + ref(db, "port"),
    "AUTHENTIK_POSTGRESQL__NAME=" + ref(db, "database"),
    "AUTHENTIK_POSTGRESQL__USER=" + ref(db, "user"),
    "AUTHENTIK_POSTGRESQL__PASSWORD=" + ref(db, "password"),
    // The first account, so that the setup page is not left open to anyone.
    "AUTHENTIK_BOOTSTRAP_EMAIL=" + input.adminEmail,
    "AUTHENTIK_BOOTSTRAP_PASSWORD=" + input.adminPassword,
  ].join("\n");
  const app = { serviceName: name, image: input.image, port: 9000 };
  app.env = shared;
  app.command = "exec dumb-init -- ak server";
  app.mounts = [{ name: "data", mountPath: "/data", sizeGB: 2 }];
  const worker = { serviceName: name + "-worker", image: input.image };
  worker.env = shared;
  worker.command = "exec dumb-init -- ak worker";
  return {
    services: [
      { type: "postgres", data: { serviceName: db, version: "16" } },
      { type: "app", data: app },
      { type: "app", data: worker },
    ],
  };
}
