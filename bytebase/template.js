// Bytebase: Database change management.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "PG_URL=postgresql://${" + db + ".user}:${" + db + ".password}@${" + db + ".host}:${" + db + ".port}/${" + db + ".database}",
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/var/opt/bytebase", sizeGB: 2 },
  ];
  return { services: [{ type: "postgres", data: { serviceName: db } }, { type: "app", data: app }] };
}
