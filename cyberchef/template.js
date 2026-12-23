// CyberChef: Encode, decode and analyse data.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 8080 };
  return { services: [{ type: "app", data: app }] };
}
