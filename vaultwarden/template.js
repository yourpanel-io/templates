// Vaultwarden: Password manager compatible with Bitwarden apps.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "DOMAIN=https://" + domain,
    "SIGNUPS_ALLOWED=" + input.signups,
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/data", sizeGB: 2 }];
  services.push({ type: "app", data: app });
  return { services };
}
