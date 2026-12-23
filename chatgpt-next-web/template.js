// NextChat: Chat interface for language models.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "CODE=" + input.accessPassword,
    "OPENAI_API_KEY=" + input.openaiApiKey,
    "BASE_URL=" + input.openaiBaseUrl,
  ].join("\n");
  return { services: [{ type: "app", data: app }] };
}
