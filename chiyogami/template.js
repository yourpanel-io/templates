// Chiyogami: Pastebin with encryption.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 8000 };
  app.env = [
    "SECRET_KEY=" + ctx.randomString(44),
  ].join("\n");
  app.mounts = [
    { name: "pastes", mountPath: "/pastes", sizeGB: 1 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
