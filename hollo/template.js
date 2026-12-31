// Hollo: Single-user fediverse microblog.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  services.push({ type: "postgres", data: { serviceName: db, version: "17" } });
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "DATABASE_URL=" + ref("url"),
    "SECRET_KEY=" + ctx.randomString(48),
    "BEHIND_PROXY=true",
    "TZ=" + input.timezone,
    "LOG_LEVEL=info",
    "DRIVE_DISK=fs",
    "FS_STORAGE_PATH=/var/lib/hollo",
    "STORAGE_URL_BASE=" + ctx.url(name) + "/assets/",
  ].join("\n");
  app.mounts = [{ name: "assets", mountPath: "/var/lib/hollo", sizeGB: 5 }];
  services.push({ type: "app", data: app });
  return { services };
}
