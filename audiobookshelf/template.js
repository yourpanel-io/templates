// Audiobookshelf: Audiobooks and podcasts.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "TZ=UTC",
  ].join("\n");
  app.mounts = [
    { name: "config", mountPath: "/config", sizeGB: 1 },
    { name: "metadata", mountPath: "/metadata", sizeGB: 5 },
    { name: "audiobooks", mountPath: "/audiobooks", sizeGB: 20 },
    { name: "podcasts", mountPath: "/podcasts", sizeGB: 10 },
  ];
  return { services: [{ type: "app", data: app }] };
}
