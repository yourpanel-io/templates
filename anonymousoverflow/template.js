// AnonymousOverflow: private Stack Overflow reader.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 8080 };
  const env = [
    "APP_URL=" + ctx.url(name),
    "JWT_SIGNING_SECRET=" + ctx.randomString(48),
    "SCRAPER=api",
  ];
  app.env = env.join("\n");
  services.push({ type: "app", data: app });
  return { services };
}
