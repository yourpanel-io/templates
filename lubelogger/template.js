// LubeLogger: Vehicle maintenance records.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "LC_ALL=en_US.UTF-8",
    "LANG=en_US.UTF-8",
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/App/data", sizeGB: 3 },
    { name: "keys", mountPath: "/root/.aspnet/DataProtection-Keys", sizeGB: 1 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
