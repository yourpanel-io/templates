// Easy!Appointments: Appointment booking.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "BASE_URL=" + ctx.url(name),
    "LANGUAGE=english",
    "DEBUG_MODE=FALSE",
    "DB_HOST=" + ref("host"),
    "DB_NAME=" + ref("database"),
    "DB_USERNAME=" + ref("user"),
    "DB_PASSWORD=" + ref("password"),
    "GOOGLE_SYNC_FEATURE=FALSE",
    "GOOGLE_CLIENT_ID=",
    "GOOGLE_CLIENT_SECRET=",
    "MAIL_PROTOCOL=mail",
    "MAIL_SMTP_DEBUG=0",
    "MAIL_SMTP_AUTH=0",
    "MAIL_SMTP_HOST=",
    "MAIL_SMTP_USER=",
    "MAIL_SMTP_PASS=",
    "MAIL_SMTP_CRYPTO=tls",
    "MAIL_SMTP_PORT=587",
    "MAIL_FROM_ADDRESS=",
    "MAIL_FROM_NAME=Appointments",
    "MAIL_REPLY_TO_ADDRESS=",
  ].join("\n");
  app.mounts = [
    { name: "storage", mountPath: "/var/www/html/storage", sizeGB: 2 },
  ];
  return {
    services: [
      { type: "mysql", data: { serviceName: db, version: "8.4" } },
      { type: "app", data: app },
    ],
  };
}
