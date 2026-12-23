// Element Web: Matrix chat client.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "ELEMENT_WEB_PORT=8080",
  ].join("\n");
  return { services: [{ type: "app", data: app }] };
}
