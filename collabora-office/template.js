// Collabora Online: Office documents in the browser.
export function generate(input, ctx) {
  const name = input.serviceName;
  const env = [
    "server_name=" + ctx.domain(name),
    "username=" + input.adminUser,
    "password=" + input.adminPassword,
    "extra_params=--o:ssl.enable=false --o:ssl.termination=true --o:mount_namespaces=false",
  ];
  if (input.wopiHost) env.push("aliasgroup1=" + input.wopiHost);
  const app = { serviceName: name, image: input.image, port: 9980 };
  app.env = env.join("\n");
  return { services: [{ type: "app", data: app }] };
}
