// drawDB: Database diagram editor.
export function generate(input, ctx) {
  const name = input.serviceName;
  return { services: [{ type: "app", data: { serviceName: name, image: input.image, port: 80 } }] };
}
