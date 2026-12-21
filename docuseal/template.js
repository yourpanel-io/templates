// DocuSeal: document signing.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const services = [{ type: "postgres", data: { serviceName: db } }];
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "DATABASE_URL=${" + db + ".url}",
    "SECRET_KEY_BASE=" + ctx.randomString(64),
    "HOST=" + ctx.domain(name),
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/data", sizeGB: 3 }];
  services.push({ type: "app", data: app });
  return { services };
}
