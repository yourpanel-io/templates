// GoToSocial: Lightweight Fediverse server.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "GTS_HOST=" + ctx.domain(name),
    "GTS_PROTOCOL=https",
    "GTS_PORT=8080",
    "GTS_BIND_ADDRESS=0.0.0.0",
    "GTS_DB_TYPE=sqlite",
    "GTS_DB_ADDRESS=/gotosocial/storage/sqlite.db",
    "GTS_STORAGE_LOCAL_BASE_PATH=/gotosocial/storage",
    "GTS_LETSENCRYPT_ENABLED=false",
    "GTS_TRUSTED_PROXIES=10.0.0.0/8,172.16.0.0/12,192.168.0.0/16",
    "GTS_ACCOUNTS_REGISTRATION_OPEN=false",
    "GTS_WAZERO_COMPILATION_CACHE=/gotosocial/storage/.cache",
  ].join("\n");
  app.mounts = [{ name: "storage", mountPath: "/gotosocial/storage", sizeGB: 10 }];
  services.push({ type: "app", data: app });
  return { services };
}
