// Grist: Spreadsheets with a relational database.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 8484 };
  app.env = [
    "APP_HOME_URL=" + ctx.url(name),
    "GRIST_SESSION_SECRET=" + ctx.randomString(48),
    "GRIST_DEFAULT_EMAIL=" + input.adminEmail,
    "GRIST_ADMIN_EMAIL=" + input.adminEmail,
    "GRIST_BOOT_KEY=" + input.bootKey,
  ].join("\n");
  app.mounts = [{ name: "persist", mountPath: "/persist", sizeGB: 5 }];
  services.push({ type: "app", data: app });
  return { services };
}
