// Stirling-PDF: PDF tools in the browser.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "DOCKER_ENABLE_SECURITY=false",
    "LANGS=en_GB",
  ].join("\n");
  app.mounts = [{ name: "configs", mountPath: "/configs", sizeGB: 1 }];
  return { services: [{ type: "app", data: app }] };
}
