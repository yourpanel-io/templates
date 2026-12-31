// Cinephage: Movies, series and music library manager.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "PORT=3000",
    "HOST=0.0.0.0",
    "ORIGIN=" + ctx.url(name),
    "BETTER_AUTH_URL=" + ctx.url(name),
    "PUBLIC_BASE_URL=" + ctx.url(name),
    "BETTER_AUTH_SECRET=" + ctx.randomString(48),
    "ENCRYPTION_MASTER_KEY=" + ctx.randomString(48),
    "TRUSTED_PROXY_ADDRESSES=10.0.0.0/8,172.16.0.0/12,192.168.0.0/16",
  ].join("\n");
  app.mounts = [
    { name: "config", mountPath: "/config", sizeGB: 5 },
    { name: "media", mountPath: "/media", sizeGB: 30 },
    { name: "downloads", mountPath: "/downloads", sizeGB: 20 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
