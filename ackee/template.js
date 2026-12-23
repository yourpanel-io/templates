// Ackee: privacy-friendly web analytics.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const services = [];
  services.push({ type: "mongo", data: { serviceName: db, version: "8.0" } });
  const app = { serviceName: name, image: input.image, port: 3000 };
  const env = [
    "ACKEE_MONGODB=" + ref(db, "url"),
    "ACKEE_PORT=3000",
    "ACKEE_USERNAME=" + input.adminUser,
    "ACKEE_PASSWORD=" + input.adminPassword,
  ];
  if (input.allowOrigin) env.push("ACKEE_ALLOW_ORIGIN=" + input.allowOrigin);
  app.env = env.join("\n");
  services.push({ type: "app", data: app });
  return { services };
}
