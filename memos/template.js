// Memos: Quick notes, like a private timeline.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const app = { serviceName: name, image: input.image, port: 5230 };
  app.mounts = [{ name: "data", mountPath: "/var/opt/memos", sizeGB: 2 }];
  services.push({ type: "app", data: app });
  return { services };
}
