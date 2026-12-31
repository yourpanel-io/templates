// Chevereto: Image and video hosting.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const services = [];
  services.push({ type: "mysql", data: { serviceName: db, version: "8.4" } });
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "CHEVERETO_DB_HOST=" + ref("host"),
    "CHEVERETO_DB_PORT=" + ref("port"),
    "CHEVERETO_DB_NAME=" + ref("database"),
    "CHEVERETO_DB_USER=" + ref("user"),
    "CHEVERETO_DB_PASS=" + ref("password"),
    "CHEVERETO_HOSTNAME=" + ctx.domain(name),
    "CHEVERETO_HOSTNAME_PATH=/",
    "CHEVERETO_HTTPS=1",
    "CHEVERETO_HEADER_CLIENT_IP=X-Forwarded-For",
    "CHEVERETO_MAX_POST_SIZE=2G",
    "CHEVERETO_MAX_UPLOAD_SIZE=2G",
  ].join("\n");
  app.mounts = [{ name: "images", mountPath: "/var/www/html/images", sizeGB: 10 }];
  services.push({ type: "app", data: app });
  return { services };
}
