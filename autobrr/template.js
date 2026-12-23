// autobrr: Download automation.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 7474 };
  app.env = [
    "AUTOBRR__HOST=0.0.0.0",
    "TZ=UTC",
  ].join("\n");
  app.mounts = [
    { name: "config", mountPath: "/config", sizeGB: 1 },
  ];
  return { services: [{ type: "app", data: app }] };
}
