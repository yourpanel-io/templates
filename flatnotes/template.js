// Flatnotes: Markdown notes in plain files.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "PUID=1000",
    "PGID=1000",
    "FLATNOTES_AUTH_TYPE=password",
    "FLATNOTES_USERNAME=" + input.username,
    "FLATNOTES_PASSWORD=" + input.password,
    "FLATNOTES_SECRET_KEY=" + ctx.randomString(48),
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/data", sizeGB: 2 }];
  services.push({ type: "app", data: app });
  return { services };
}
