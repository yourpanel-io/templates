// Botpress: Chatbot builder.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "BP_PRODUCTION=true",
    "DATABASE_URL=${" + db + ".url}",
    "BPFS_STORAGE=database",
    "EXTERNAL_URL=" + ctx.url(name),
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/botpress/data", sizeGB: 5 }];
  return {
    services: [
      { type: "postgres", data: { serviceName: db, version: "16" } },
      { type: "app", data: app },
    ],
  };
}
