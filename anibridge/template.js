// AniBridge: sync anime watch history.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 4848 };
  const env = [
    "AB_WEB__BASIC_AUTH__USERNAME=" + input.adminUser,
    "AB_WEB__BASIC_AUTH__PASSWORD=" + input.adminPassword,
    "TZ=" + input.timezone,
  ];
  app.env = env.join("\n");
  app.mounts = [
    { name: "config", mountPath: "/config", sizeGB: 2 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
