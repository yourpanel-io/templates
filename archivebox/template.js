// ArchiveBox: Web page archiving.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 5797 };
  app.env = [
    "ADMIN_USERNAME=admin",
    "ADMIN_PASSWORD=" + input.adminPassword,
    "BASE_URL=" + ctx.url(name),
    "ALLOWED_HOSTS=*",
    "CSRF_TRUSTED_ORIGINS=" + ctx.url(name),
    "SERVER_SECURITY_MODE=safe-onedomain-nojsreplay",
    "PUBLIC_INDEX=False",
    "PERMISSIONS=private",
    "PUBLIC_ADD_VIEW=False",
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/data", sizeGB: 20 },
  ];
  return { services: [{ type: "app", data: app }] };
}
