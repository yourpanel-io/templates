// Cloud Commander: File manager in the browser.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 8000 };
  app.env = [
    "CLOUDCMD_AUTH=true",
    "CLOUDCMD_USERNAME=" + input.adminUser,
    "CLOUDCMD_PASSWORD=" + input.adminPassword,
    "CLOUDCMD_ROOT=/data",
    "CLOUDCMD_TERMINAL=false",
    "CLOUDCMD_CONSOLE=false",
    "CLOUDCMD_CONFIG_AUTH=false",
  ].join("\n");
  app.mounts = [
    { name: "files", mountPath: "/data", sizeGB: 5 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
