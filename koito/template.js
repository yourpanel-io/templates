// Koito: Music scrobbler and listening stats.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 4110 };
  app.env = [
    "KOITO_DEFAULT_USERNAME=" + input.adminUser,
    "KOITO_DEFAULT_PASSWORD=" + input.adminPassword,
    "KOITO_CONFIG_DIR=/etc/koito",
    "KOITO_LISTEN_PORT=4110",
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/etc/koito", sizeGB: 2 }];
  return { services: [{ type: "app", data: app }] };
}
