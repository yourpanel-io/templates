// Forgejo: community Git hosting.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "17" } });
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "FORGEJO__database__DB_TYPE=postgres",
    "FORGEJO__database__HOST=" + ref("host") + ":" + ref("port"),
    "FORGEJO__database__NAME=" + ref("database"),
    "FORGEJO__database__USER=" + ref("user"),
    "FORGEJO__database__PASSWD=" + ref("password"),
    "FORGEJO__server__ROOT_URL=https://" + domain + "/",
    "FORGEJO__server__DOMAIN=" + domain,
    "FORGEJO__server__DISABLE_SSH=true",
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/var/lib/gitea", sizeGB: 10 },
    { name: "config", mountPath: "/etc/gitea", sizeGB: 1 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
