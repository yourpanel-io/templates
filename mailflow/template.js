// MailFlow: webmail for your existing mailboxes.
export function generate(input, ctx) {
  const name = input.serviceName;
  const backend = name + "-backend";
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  // The secrets are documented as hexadecimal.
  const hex = (n) => ctx.randomString(n).split("").map((c) => "0123456789abcdef"[c.charCodeAt(0) % 16]).join("");
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "16" } });
  const api = { serviceName: backend, image: input.backendImage };
  api.env = [
    "NODE_ENV=production",
    "PORT=3000",
    "APP_URL=" + ctx.url(name),
    "FRONTEND_URL=" + ctx.url(name),
    "SESSION_SECRET=" + hex(64),
    "ENCRYPTION_KEY=" + hex(64),
    "DB_HOST=" + ref("host"),
    "DB_PORT=" + ref("port"),
    "DB_NAME=" + ref("database"),
    "DB_USER=" + ref("user"),
    "DB_PASSWORD=" + ref("password"),
    "TRUST_PROXY_HOPS=2",
  ].join("\n");
  services.push({ type: "app", data: api });
  const web = { serviceName: name, image: input.image, port: 80 };
  web.env = [
    "TLS_MODE=off",
    "BACKEND_HOST=" + backend,
    "BACKEND_PORT=3000",
  ].join("\n");
  services.push({ type: "app", data: web });
  return { services };
}
