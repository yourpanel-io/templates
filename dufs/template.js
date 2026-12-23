// Dufs: File server with uploads.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 5000 };
  app.env = [
    "DUFS_SERVE_PATH=/data",
    "DUFS_ALLOW_ALL=true",
    "DUFS_AUTH=" + input.user + ":" + input.password + "@/:rw",
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/data", sizeGB: input.disk }];
  return { services: [{ type: "app", data: app }] };
}
