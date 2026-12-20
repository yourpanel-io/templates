// WordPress: Blog and website builder with its database.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const dbData = { serviceName: db };
  services.push({ type: "mariadb", data: dbData });
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "WORDPRESS_DB_HOST=" + ref("host") + ":" + ref("port"),
    "WORDPRESS_DB_NAME=" + ref("database"),
    "WORDPRESS_DB_USER=" + ref("user"),
    "WORDPRESS_DB_PASSWORD=" + ref("password"),
  ].join("\n");
  app.mounts = [{ name: "site", mountPath: "/var/www/html", sizeGB: 5 }];
  services.push({ type: "app", data: app });
  return { services };
}
