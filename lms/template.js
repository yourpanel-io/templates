// LMS: Music streaming server.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 5082 };
  app.mounts = [
    { name: "data", mountPath: "/var/lms", sizeGB: 2 },
    { name: "music", mountPath: "/music", sizeGB: 30 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
