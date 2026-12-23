// ClickHouse: Analytics database.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 8123 };
  app.env = [
    "CLICKHOUSE_USER=" + input.adminUser,
    "CLICKHOUSE_PASSWORD=" + input.adminPassword,
    "CLICKHOUSE_DEFAULT_ACCESS_MANAGEMENT=1",
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/var/lib/clickhouse", sizeGB: 20 },
    { name: "logs", mountPath: "/var/log/clickhouse-server", sizeGB: 1 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
