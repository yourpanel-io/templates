// Ghost: Publishing and newsletters.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const dbData = { serviceName: db };
  dbData.version = "8.4";
  services.push({ type: "mysql", data: dbData });
  const app = { serviceName: name, image: input.image, port: 2368 };
  app.env = [
    "url=https://" + domain,
    "NODE_ENV=production",
    "database__client=mysql",
    "database__connection__host=" + ref("host"),
    "database__connection__port=" + ref("port"),
    "database__connection__user=" + ref("user"),
    "database__connection__password=" + ref("password"),
    "database__connection__database=" + ref("database"),
  ].join("\n");
  app.mounts = [{ name: "content", mountPath: "/var/lib/ghost/content", sizeGB: 5 }];
  services.push({ type: "app", data: app });
  return { services };
}
