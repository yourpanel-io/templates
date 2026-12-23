// ArcadeDB: Multi-model database.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 2480 };
  app.env = [
    "ARCADEDB_SETTINGS=-Darcadedb.server.rootPassword=" + input.rootPassword,
  ].join("\n");
  app.mounts = [
    { name: "databases", mountPath: "/home/arcadedb/databases", sizeGB: 10 },
    { name: "config", mountPath: "/home/arcadedb/config", sizeGB: 1 },
    { name: "backups", mountPath: "/home/arcadedb/backups", sizeGB: 5 },
  ];
  return { services: [{ type: "app", data: app }] };
}
