// ConvertX: File converter.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "JWT_SECRET=" + ctx.randomString(48),
    "ACCOUNT_REGISTRATION=false",
    "ALLOW_UNAUTHENTICATED=false",
    "TRUST_PROXY=true",
    "TZ=UTC",
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/app/data", sizeGB: 5 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
