// 4ga Boards: kanban boards for teams.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "17" } });
  const app = { serviceName: name, image: input.image, port: 1337 };
  const env = [
    "BASE_URL=" + ctx.url(name),
    "SECRET_KEY=" + ctx.randomString(64),
    "DATABASE_URL=" + ref(db, "url"),
    "NODE_ENV=production",
    "DEFAULT_ADMIN_EMAIL=" + input.adminEmail,
    "DEFAULT_ADMIN_PASSWORD=" + input.adminPassword,
    "DEFAULT_ADMIN_NAME=Admin",
    "DEFAULT_ADMIN_USERNAME=admin",
    "DEFAULT_REGISTRATION_ENABLED=false",
  ];
  app.env = env.join("\n");
  app.mounts = [
    { name: "avatars", mountPath: "/app/public/user-avatars", sizeGB: 1 },
    { name: "backgrounds", mountPath: "/app/public/project-background-images", sizeGB: 1 },
    { name: "attachments", mountPath: "/app/private/attachments", sizeGB: 5 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
