// Docling Serve: Document conversion API.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 5001 };
  app.env = [
    "DOCLING_SERVE_API_KEY=" + (input.apiKey || ctx.randomPassword(32)),
    "DOCLING_SERVE_ENABLE_UI=true",
  ].join("\n");
  return { services: [{ type: "app", data: app }] };
}
