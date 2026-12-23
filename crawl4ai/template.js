// Crawl4AI: Web crawler API for AI.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 11235 };
  app.env = "CRAWL4AI_API_TOKEN=" + input.apiToken;
  return { services: [{ type: "app", data: app }] };
}
