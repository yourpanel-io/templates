// Baby Buddy: Baby care tracking.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 8000 };
  app.env = [
    "CSRF_TRUSTED_ORIGINS=" + ctx.url(name),
    "TZ=" + input.timezone,
  ].join("\n");
  app.mounts = [
    { name: "config", mountPath: "/config", sizeGB: 2 },
  ];
  return { services: [{ type: "app", data: app }] };
}
