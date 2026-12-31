// Budibase: Internal tools and forms.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  // The single image makes and keeps its own secrets in /data/.env on first start.
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "BUDIBASE_ENVIRONMENT=PRODUCTION",
    "DEPLOYMENT_ENVIRONMENT=docker",
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/data", sizeGB: 20 }];
  services.push({ type: "app", data: app });
  return { services };
}
