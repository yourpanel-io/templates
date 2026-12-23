// Backrest: Restic backups with a web interface.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 9898 };
  app.env = [
    "BACKREST_PORT=0.0.0.0:9898",
    "BACKREST_DATA=/data",
    "BACKREST_CONFIG=/config/config.json",
    "XDG_CACHE_HOME=/cache",
    "TMPDIR=/tmp",
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/data", sizeGB: 1 },
    { name: "config", mountPath: "/config", sizeGB: 1 },
    { name: "cache", mountPath: "/cache", sizeGB: 5 },
    { name: "rclone", mountPath: "/root/.config/rclone", sizeGB: 1 },
    { name: "userdata", mountPath: "/userdata", sizeGB: 5 },
    { name: "repos", mountPath: "/repos", sizeGB: 10 },
  ];
  return { services: [{ type: "app", data: app }] };
}
