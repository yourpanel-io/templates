// LibreChat: chat with many language models.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const search = name + "-search";
  const ref = (service, key) => "${" + service + "." + key + "}";
  // CREDS_KEY and CREDS_IV must be hexadecimal.
  const hex = (n) => ctx.randomString(n).split("").map((c) => "0123456789abcdef"[c.charCodeAt(0) % 16]).join("");
  const meiliKey = ctx.randomString(40);
  const services = [];
  services.push({ type: "mongo", data: { serviceName: db, version: "8.0" } });
  const meili = { serviceName: search, image: input.searchImage };
  meili.env = [
    "MEILI_MASTER_KEY=" + meiliKey,
    "MEILI_NO_ANALYTICS=true",
  ].join("\n");
  meili.mounts = [{ name: "data", mountPath: "/meili_data", sizeGB: 2 }];
  services.push({ type: "app", data: meili });
  const app = { serviceName: name, image: input.image, port: 3080 };
  app.env = [
    "HOST=0.0.0.0",
    "PORT=3080",
    "TRUST_PROXY=1",
    "DOMAIN_CLIENT=" + ctx.url(name),
    "DOMAIN_SERVER=" + ctx.url(name),
    "MONGO_URI=" + ref(db, "url"),
    "SEARCH=true",
    "MEILI_HOST=http://" + search + ":7700",
    "MEILI_MASTER_KEY=" + meiliKey,
    "MEILI_NO_ANALYTICS=true",
    "CREDS_KEY=" + hex(64),
    "CREDS_IV=" + hex(32),
    "JWT_SECRET=" + ctx.randomString(64),
    "JWT_REFRESH_SECRET=" + ctx.randomString(64),
    "ALLOW_EMAIL_LOGIN=true",
    "ALLOW_REGISTRATION=true",
    "ALLOW_SOCIAL_LOGIN=false",
    "ALLOW_UNVERIFIED_EMAIL_LOGIN=true",
    "OPENAI_API_KEY=user_provided",
    "GOOGLE_KEY=user_provided",
  ].join("\n");
  app.mounts = [
    { name: "images", mountPath: "/app/client/public/images", sizeGB: 5 },
    { name: "uploads", mountPath: "/app/uploads", sizeGB: 5 },
    { name: "logs", mountPath: "/app/logs", sizeGB: 1 },
    { name: "data", mountPath: "/app/data", sizeGB: 1 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
