// draw.io: diagrams in the browser.
export function generate(input, ctx) {
  const app = { serviceName: input.serviceName, image: input.image, port: 8080 };
  return { services: [{ type: "app", data: app }] };
}
