// CloudBeaver: Database manager in the browser.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 8978 };
  app.env = [
    "CB_SERVER_NAME=CloudBeaver",
    "CB_ADMIN_NAME=" + input.adminUser,
    "CB_ADMIN_PASSWORD=" + input.adminPassword,
  ].join("\n");
  app.mounts = [
    { name: "workspace", mountPath: "/opt/cloudbeaver/workspace", sizeGB: 2 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
