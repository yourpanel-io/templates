// FCaptcha: Self-hosted CAPTCHA.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "PORT=3000",
    // Signs the tokens; kept apart from the secret backends present to verify them.
    "FCAPTCHA_SECRET=" + ctx.randomString(64),
    "FCAPTCHA_VERIFY_SECRET=" + input.verifySecret,
  ].join("\n");
  services.push({ type: "app", data: app });
  return { services };
}
