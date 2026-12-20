// ntfy: Notifications over simple HTTP requests.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "NTFY_BASE_URL=https://" + domain,
    "NTFY_CACHE_FILE=/var/cache/ntfy/cache.db",
    "NTFY_BEHIND_PROXY=true",
  ].join("\n");
  app.command = "ntfy serve";
  app.mounts = [{ name: "cache", mountPath: "/var/cache/ntfy", sizeGB: 1 }];
  services.push({ type: "app", data: app });
  return { services };
}
