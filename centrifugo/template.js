// Centrifugo: Real-time messaging server.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 8000 };
  app.env = [
    "CENTRIFUGO_HEALTH_ENABLED=true",
    "CENTRIFUGO_ADMIN_ENABLED=true",
    "CENTRIFUGO_ADMIN_PASSWORD=" + input.adminPassword,
    "CENTRIFUGO_ADMIN_SECRET=" + ctx.randomString(48),
    "CENTRIFUGO_CLIENT_TOKEN_HMAC_SECRET_KEY=" + ctx.randomString(48),
    "CENTRIFUGO_HTTP_API_KEY=" + ctx.randomString(40),
    "CENTRIFUGO_CLIENT_ALLOWED_ORIGINS=" + input.allowedOrigins,
  ].join("\n");
  return { services: [{ type: "app", data: app }] };
}
