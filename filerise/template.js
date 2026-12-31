// FileRise: File manager and sharing.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "TIMEZONE=" + input.timezone,
    "TOTAL_UPLOAD_SIZE=10G",
    "SECURE=true",
    "SCAN_ON_START=true",
    "CHOWN_ON_START=true",
    "FR_PUBLISHED_URL=" + ctx.url(name),
    "FR_TRUSTED_PROXIES=10.0.0.0/8",
    "FR_IP_HEADER=X-Forwarded-For",
  ].join("\n");
  app.mounts = [
    { name: "uploads", mountPath: "/var/www/uploads", sizeGB: input.disk },
    { name: "users", mountPath: "/var/www/users", sizeGB: 1 },
    { name: "metadata", mountPath: "/var/www/metadata", sizeGB: 1 },
  ];
  return { services: [{ type: "app", data: app }] };
}
