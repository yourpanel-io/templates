// InfluxDB: Time series database.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 8086 };
  app.env = [
    "DOCKER_INFLUXDB_INIT_MODE=setup",
    "DOCKER_INFLUXDB_INIT_USERNAME=" + input.adminUser,
    "DOCKER_INFLUXDB_INIT_PASSWORD=" + input.adminPassword,
    "DOCKER_INFLUXDB_INIT_ORG=" + input.org,
    "DOCKER_INFLUXDB_INIT_BUCKET=" + input.bucket,
    "DOCKER_INFLUXDB_INIT_ADMIN_TOKEN=" + ctx.randomString(48),
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/var/lib/influxdb2", sizeGB: 10 },
    { name: "config", mountPath: "/etc/influxdb2", sizeGB: 1 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
