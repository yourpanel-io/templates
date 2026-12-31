// CodeX Docs: Documentation site with a block editor.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  services.push({ type: "mongo", data: { serviceName: db, version: "8.0" } });
  const app = { serviceName: name, image: input.image, port: 3000 };
  // Settings come from APP_CONFIG_ variables; the app still reads docs-config.yaml, so an empty one is made.
  app.command = "[ -f docs-config.yaml ] || echo '{}' > docs-config.yaml; exec node dist/backend/app.js";
  app.env = [
    "APP_CONFIG_host=0.0.0.0",
    "APP_CONFIG_auth_password=" + input.password,
    "APP_CONFIG_auth_secret=" + ctx.randomString(48),
    "APP_CONFIG_database_driver=mongodb",
    "APP_CONFIG_database_mongodb_uri=" + ref("url"),
    "APP_CONFIG_uploads_driver=local",
    "APP_CONFIG_uploads_local_path=/usr/src/app/uploads",
  ].join("\n");
  app.mounts = [{ name: "uploads", mountPath: "/usr/src/app/uploads", sizeGB: 5 }];
  services.push({ type: "app", data: app });
  return { services };
}
