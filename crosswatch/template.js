// CrossWatch: Sync watch history between media apps.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 8787 };
  app.env = "TZ=" + input.timezone;
  app.mounts = [{ name: "config", mountPath: "/config", sizeGB: 2 }];
  return { services: [{ type: "app", data: app }] };
}
