// Cap CAPTCHA: Proof-of-work CAPTCHA.
export function generate(input, ctx) {
  const name = input.serviceName;
  const cache = name + "-cache";
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "ADMIN_KEY=" + input.adminKey,
    "REDIS_URL=${" + cache + ".url}",
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/usr/src/app/data", sizeGB: 1 },
  ];
  return { services: [{ type: "redis", data: { serviceName: cache } }, { type: "app", data: app }] };
}
