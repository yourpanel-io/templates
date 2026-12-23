// Answer: Question and answer community.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "AUTO_INSTALL=true",
    "DB_TYPE=sqlite3",
    "DB_FILE=/data/sqlite3/answer.db",
    "LANGUAGE=en-US",
    "SITE_NAME=Answer",
    "SITE_URL=" + ctx.url(name),
    "CONTACT_EMAIL=" + input.adminEmail,
    "ADMIN_NAME=admin",
    "ADMIN_EMAIL=" + input.adminEmail,
    "ADMIN_PASSWORD=" + input.adminPassword,
    "EXTERNAL_CONTENT_DISPLAY=ask_before_display",
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/data", sizeGB: 5 },
  ];
  return { services: [{ type: "app", data: app }] };
}
