// Enclosed: Private notes and file sharing.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 8787 };
  app.env = [
    "AUTHENTICATION_JWT_SECRET=" + ctx.randomString(48),
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/app/.data", sizeGB: 2 },
  ];
  if (input.users) {
    app.env += "\nPUBLIC_IS_AUTHENTICATION_REQUIRED=true\nAUTHENTICATION_USERS=" + input.users;
  }
  return { services: [{ type: "app", data: app }] };
}
