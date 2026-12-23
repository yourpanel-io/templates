// ChartDB: Database diagram editor.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "DISABLE_ANALYTICS=true",
  ].join("\n");
  return { services: [{ type: "app", data: app }] };
}
