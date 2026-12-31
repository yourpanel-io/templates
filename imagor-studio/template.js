// Imagor Studio: Image gallery with a built-in editor.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 8000 };
  app.env = [
    "PORT=8000",
    "DATABASE_URL=sqlite:///app/data/imagor-studio.db",
    "FILE_STORAGE_BASE_DIR=/app/gallery",
    // The entrypoint only hands /app/data to its user; root keeps the gallery volume writable.
    "PUID=0",
    "PGID=0",
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/app/data", sizeGB: 1 },
    { name: "gallery", mountPath: "/app/gallery", sizeGB: input.disk },
  ];
  return { services: [{ type: "app", data: app }] };
}
