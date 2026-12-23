// 13ft: read pages behind paywalls.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 5000 };
  return { services: [{ type: "app", data: app }] };
}
