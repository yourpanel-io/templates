// listmonk: Newsletters and mailing lists.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const dbData = { serviceName: db };
  services.push({ type: "postgres", data: dbData });
  const app = { serviceName: name, image: input.image, port: 9000 };
  app.env = [
    "LISTMONK_app__address=0.0.0.0:9000",
    "LISTMONK_db__host=" + ref("host"),
    "LISTMONK_db__port=" + ref("port"),
    "LISTMONK_db__user=" + ref("user"),
    "LISTMONK_db__password=" + ref("password"),
    "LISTMONK_db__database=" + ref("database"),
    "LISTMONK_db__ssl_mode=disable",
    "LISTMONK_ADMIN_USER=" + input.adminUser,
    "LISTMONK_ADMIN_PASSWORD=" + input.adminPassword,
  ].join("\n");
  app.command = "./listmonk --install --idempotent --yes --config '' && ./listmonk --upgrade --yes --config '' && ./listmonk --config ''";
  app.mounts = [{ name: "uploads", mountPath: "/listmonk/uploads", sizeGB: 2 }];
  services.push({ type: "app", data: app });
  return { services };
}
