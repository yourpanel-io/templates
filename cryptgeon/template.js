// Cryptgeon: Self-destructing encrypted notes and files.
export function generate(input, ctx) {
  const name = input.serviceName;
  const cache = name + "-redis";
  const services = [];
  services.push({ type: "redis", data: { serviceName: cache, version: "7.4" } });
  const app = { serviceName: name, image: input.image, port: 8000 };
  app.env = [
    "REDIS=${" + cache + ".url}",
    "SIZE_LIMIT=" + input.sizeLimit,
  ].join("\n");
  services.push({ type: "app", data: app });
  return { services };
}
