// AdGuard Home Sync: copy settings between AdGuard Homes.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 8080 };
  const env = [
    "ORIGIN_URL=" + input.originUrl,
    "ORIGIN_USERNAME=" + input.originUsername,
    "ORIGIN_PASSWORD=" + input.originPassword,
    "REPLICA1_URL=" + input.replicaUrl,
    "REPLICA1_USERNAME=" + input.replicaUsername,
    "REPLICA1_PASSWORD=" + input.replicaPassword,
    "CRON=" + input.cron,
    "RUN_ON_START=true",
    "API_PORT=8080",
    "API_USERNAME=admin",
    "API_PASSWORD=" + input.statusPassword,
  ];
  app.env = env.join("\n");
  services.push({ type: "app", data: app });
  return { services };
}
