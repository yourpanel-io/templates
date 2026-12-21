// Mattermost: team chat.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const services = [{ type: "postgres", data: { serviceName: db } }];
  const app = { serviceName: name, image: input.image, port: 8065 };
  app.env = [
    "MM_SQLSETTINGS_DRIVERNAME=postgres",
    "MM_SQLSETTINGS_DATASOURCE=${" + db + ".url}?sslmode=disable&connect_timeout=10",
    "MM_SERVICESETTINGS_SITEURL=" + ctx.url(name),
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/mattermost/data", sizeGB: 5 },
    { name: "config", mountPath: "/mattermost/config", sizeGB: 1 },
    { name: "plugins", mountPath: "/mattermost/plugins", sizeGB: 1 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
