// Open WebUI: chat interface for AI models.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "WEBUI_URL=" + ctx.url(name),
    "WEBUI_SECRET_KEY=" + ctx.randomString(48),
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/app/backend/data", sizeGB: 5 }];
  return { services: [{ type: "app", data: app }] };
}
