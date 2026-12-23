// DumbPad: Simple notepad.
export function generate(input, ctx) {
  const name = input.serviceName;
  // The app takes digits only, so a PIN is derived when none was typed.
  const pin = input.pin || Array.from(ctx.randomString(10), (c) => c.charCodeAt(0) % 10).join("");
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "DUMBPAD_PIN=" + pin,
    "BASE_URL=" + ctx.url(name),
    "ALLOWED_ORIGINS=" + ctx.url(name),
    "TRUST_PROXY=true",
    "TRUSTED_PROXY_IPS=10.42.0.0/16",
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/app/data", sizeGB: 1 },
  ];
  return { services: [{ type: "app", data: app }] };
}
