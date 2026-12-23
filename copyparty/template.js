// copyparty: File server with resumable uploads.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 3923 };
  app.env = [
    "ADMIN_PASSWORD=" + input.password,
    "PYTHONUNBUFFERED=1",
  ].join("\n");
  // Without an account and a volume rule the folder is writable by anyone.
  app.command = 'exec /bin/ash /z/cpp.sh -c /z/initcfg --rproxy -1 --xff-src lan --hist /cfg/hists -a "admin:$ADMIN_PASSWORD" -v /w::A,admin';
  app.mounts = [
    { name: "files", mountPath: "/w", sizeGB: 20 },
    { name: "config", mountPath: "/cfg", sizeGB: 1 },
  ];
  return { services: [{ type: "app", data: app }] };
}
