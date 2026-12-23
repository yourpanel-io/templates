// ByteStash: Code snippet storage.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 5000 };
  app.env = [
    "JWT_SECRET=" + ctx.randomString(64),
    "TOKEN_EXPIRY=24h",
    "ALLOW_NEW_ACCOUNTS=false",
    "ALLOW_PASSWORD_CHANGES=true",
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/data/snippets", sizeGB: 2 },
  ];
  return { services: [{ type: "app", data: app }] };
}
