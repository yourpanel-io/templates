// HumHub: Social network for teams and communities.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  services.push({ type: "mariadb", data: { serviceName: db } });
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    // The panel terminates TLS, so the built-in web server serves plain HTTP.
    "SERVER_NAME=:80",
    "HUMHUB_CONFIG__COMPONENTS__DB__DSN=mysql:host=" + ref("host") + ";port=" + ref("port") + ";dbname=" + ref("database"),
    "HUMHUB_CONFIG__COMPONENTS__DB__USERNAME=" + ref("user"),
    "HUMHUB_CONFIG__COMPONENTS__DB__PASSWORD=" + ref("password"),
    'HUMHUB_WEB_CONFIG__COMPONENTS__REQUEST__TRUSTED_HOSTS=["10.0.0.0/8","172.16.0.0/12","192.168.0.0/16","100.64.0.0/10"]',
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/data", sizeGB: 5 }];
  services.push({ type: "app", data: app });
  return { services };
}
