// Linkwarden: bookmark manager and archive.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const search = name + "-search";
  const meiliKey = ctx.randomString(40);
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "16" } });
  const meili = { serviceName: search, image: input.searchImage };
  meili.env = [
    "MEILI_MASTER_KEY=" + meiliKey,
    "MEILI_NO_ANALYTICS=true",
  ].join("\n");
  meili.mounts = [{ name: "data", mountPath: "/meili_data", sizeGB: 2 }];
  services.push({ type: "app", data: meili });
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "AUTH_URL=" + ctx.url(name),
    "NEXTAUTH_URL=" + ctx.url(name) + "/api/v1/auth",
    "AUTH_SECRET=" + ctx.randomString(48),
    "NEXTAUTH_SECRET=" + ctx.randomString(48),
    "DATABASE_URL=${" + db + ".url}",
    "MEILI_HOST=http://" + search + ":7700",
    "MEILI_MASTER_KEY=" + meiliKey,
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/data/data", sizeGB: 10 }];
  services.push({ type: "app", data: app });
  return { services };
}
