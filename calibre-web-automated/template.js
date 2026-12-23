// Calibre-Web Automated: E-book library with automatic import.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 8083 };
  app.env = [
    "PUID=1000",
    "PGID=1000",
    "TZ=" + input.timezone,
  ].join("\n");
  app.mounts = [
    { name: "config", mountPath: "/config", sizeGB: 2 },
    { name: "library", mountPath: "/calibre-library", sizeGB: 10 },
    { name: "ingest", mountPath: "/cwa-book-ingest", sizeGB: 1 },
  ];
  return { services: [{ type: "app", data: app }] };
}
