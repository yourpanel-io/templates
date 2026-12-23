// Drupal: Content management system.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const app = { serviceName: name, image: input.image, port: 80 };
  app.mounts = [
    { name: "sites", mountPath: "/opt/drupal/web/sites", sizeGB: 3 },
    { name: "modules", mountPath: "/opt/drupal/web/modules", sizeGB: 1 },
    { name: "themes", mountPath: "/opt/drupal/web/themes", sizeGB: 1 },
    { name: "profiles", mountPath: "/opt/drupal/web/profiles", sizeGB: 1 },
  ];
  return {
    services: [
      { type: "mariadb", data: { serviceName: db } },
      { type: "app", data: app },
    ],
  };
}
