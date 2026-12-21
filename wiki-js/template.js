// Wiki.js: wiki.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const services = [{ type: "postgres", data: { serviceName: db } }];
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "DB_TYPE=postgres",
    "DB_HOST=" + ref("host"),
    "DB_PORT=" + ref("port"),
    "DB_USER=" + ref("user"),
    "DB_PASS=" + ref("password"),
    "DB_NAME=" + ref("database"),
  ].join("\n");
  services.push({ type: "app", data: app });
  return { services };
}
