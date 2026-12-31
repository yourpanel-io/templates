// FlashPaper: One-time encrypted secret sharing.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "SITE_TITLE=FlashPaper",
    "DISPLAY_LOGO=true",
    "DISPLAY_TITLE=false",
    "RETURN_FULL_URL=true",
    "BASE_URL=" + ctx.url(name),
    "MAX_SECRET_LENGTH=3000",
    "PRUNE_ENABLED=true",
    "PRUNE_MIN_DAYS=365",
    "PRUNE_MAX_DAYS=730",
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/var/www/html/data", sizeGB: 1 }];
  return { services: [{ type: "app", data: app }] };
}
