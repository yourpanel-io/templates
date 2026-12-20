// NocoDB: Spreadsheet interface over a database.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const dbData = { serviceName: db };
  services.push({ type: "postgres", data: dbData });
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "NC_DB=pg://" + ref("host") + ":" + ref("port") + "?u=" + ref("user") + "&p=" + ref("password") + "&d=" + ref("database"),
    "NC_PUBLIC_URL=https://" + domain,
    "NC_AUTH_JWT_SECRET=" + ctx.randomString(40),
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/usr/app/data", sizeGB: 2 }];
  services.push({ type: "app", data: app });
  return { services };
}
