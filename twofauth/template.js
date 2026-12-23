// 2FAuth: two-factor codes in the browser.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 8000 };
  const env = [
    "APP_NAME=2FAuth",
    "APP_ENV=production",
    "APP_KEY=" + ctx.randomString(32),
    "APP_URL=" + ctx.url(name),
    "DB_CONNECTION=sqlite",
    "DB_DATABASE=/srv/database/database.sqlite",
    "TRUSTED_PROXIES=*",
  ];
  app.env = env.join("\n");
  app.mounts = [
    { name: "data", mountPath: "/2fauth", sizeGB: 2 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
