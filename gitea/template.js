// Gitea: Lightweight Git hosting.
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
    "GITEA__database__DB_TYPE=postgres",
    "GITEA__database__HOST=" + ref("host") + ":" + ref("port"),
    "GITEA__database__NAME=" + ref("database"),
    "GITEA__database__USER=" + ref("user"),
    "GITEA__database__PASSWD=" + ref("password"),
    "GITEA__server__ROOT_URL=https://" + domain + "/",
    "GITEA__server__DOMAIN=" + domain,
    "GITEA__server__DISABLE_SSH=true",
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/var/lib/gitea", sizeGB: 5 }, { name: "config", mountPath: "/etc/gitea", sizeGB: 1 }];
  services.push({ type: "app", data: app });
  return { services };
}
