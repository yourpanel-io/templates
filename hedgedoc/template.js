// HedgeDoc: Collaborative Markdown editor.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  services.push({ type: "postgres", data: { serviceName: db } });
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "CMD_DB_URL=" + ref("url"),
    "CMD_DOMAIN=" + ctx.domain(name),
    "CMD_PROTOCOL_USESSL=true",
    "CMD_URL_ADDPORT=false",
    "CMD_PORT=3000",
    "CMD_SESSION_SECRET=" + ctx.randomString(48),
    "CMD_ALLOW_ANONYMOUS=false",
    "CMD_ALLOW_EMAIL_REGISTER=true",
  ].join("\n");
  app.mounts = [{ name: "uploads", mountPath: "/hedgedoc/public/uploads", sizeGB: 2 }];
  services.push({ type: "app", data: app });
  return { services };
}
