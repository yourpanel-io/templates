// FluidCalendar: Calendar with task scheduling.
export function generate(input, ctx) {
  const name = input.serviceName;
  const url = ctx.url(name);
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  services.push({ type: "postgres", data: { serviceName: db, version: "16" } });
  // TOKEN_ENCRYPTION_KEY must be 64 hex characters.
  const hex = ctx.randomString(64).split("").map((c) => "0123456789abcdef"[c.charCodeAt(0) % 16]).join("");
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "DATABASE_URL=" + ref("url"),
    "NEXTAUTH_URL=" + url,
    "NEXT_PUBLIC_APP_URL=" + url,
    "NEXT_PUBLIC_SITE_URL=" + url,
    "NEXTAUTH_SECRET=" + ctx.randomString(48),
    "TOKEN_ENCRYPTION_KEY=" + hex,
    "NEXT_PUBLIC_ENABLE_SAAS_FEATURES=false",
    "PORT=3000",
    "HOSTNAME=0.0.0.0",
  ].join("\n");
  services.push({ type: "app", data: app });
  return { services };
}
