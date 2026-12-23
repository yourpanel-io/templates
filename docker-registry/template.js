// Docker Registry: Private container images.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 5000 };
  app.env = [
    "REGISTRY_AUTH=htpasswd",
    "REGISTRY_AUTH_HTPASSWD_REALM=Registry",
    // Made by the registry on first start when the file is not there.
    "REGISTRY_AUTH_HTPASSWD_PATH=/var/lib/registry/auth/htpasswd",
    "REGISTRY_HTTP_SECRET=" + ctx.randomString(48),
    "REGISTRY_STORAGE_DELETE_ENABLED=true",
    "OTEL_TRACES_EXPORTER=none",
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/var/lib/registry", sizeGB: 20 }];
  return { services: [{ type: "app", data: app }] };
}
