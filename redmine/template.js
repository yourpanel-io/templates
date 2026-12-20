// Redmine: Project management and issue tracking.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const dbData = { serviceName: db };
  services.push({ type: "postgres", data: dbData });
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "REDMINE_DB_POSTGRES=" + ref("host"),
    "REDMINE_DB_PORT=" + ref("port"),
    "REDMINE_DB_DATABASE=" + ref("database"),
    "REDMINE_DB_USERNAME=" + ref("user"),
    "REDMINE_DB_PASSWORD=" + ref("password"),
    "REDMINE_SECRET_KEY_BASE=" + ctx.randomString(64),
  ].join("\n");
  app.mounts = [{ name: "files", mountPath: "/usr/src/redmine/files", sizeGB: 5, shared: true }];
  services.push({ type: "app", data: app });
  return { services };
}
