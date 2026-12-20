// IT Tools: Handy tools for developers.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const services = [];
  const app = { serviceName: name, image: input.image, port: 80 };
  services.push({ type: "app", data: app });
  return { services };
}
