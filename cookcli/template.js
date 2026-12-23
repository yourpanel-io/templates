// CookCLI: Cooklang recipe web server.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 9080 };
  app.env = [
    "COOK_CONFIG_DIR=/config",
    "COOK_CORS_ORIGIN=" + ctx.url(name),
    "ADMIN_PASSWORD=" + input.password,
  ].join("\n");
  // Adds the admin account once; the command refuses a name that already exists.
  app.command = "printf '%s\\n' \"$ADMIN_PASSWORD\" | cook server user add admin || true; exec cook server /recipes --host";
  app.mounts = [
    { name: "recipes", mountPath: "/recipes", sizeGB: 1 },
    { name: "config", mountPath: "/config", sizeGB: 1 },
  ];
  return { services: [{ type: "app", data: app }] };
}
