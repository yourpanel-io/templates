// Keila: Email newsletters.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  services.push({ type: "postgres", data: { serviceName: db } });
  const app = { serviceName: name, image: input.image, port: 4000 };
  const env = [
    "DB_URL=" + ref("url"),
    "URL_HOST=" + ctx.domain(name),
    "URL_SCHEMA=https",
    "URL_PORT=443",
    "PORT=4000",
    "SECRET_KEY_BASE=" + ctx.randomString(64),
    "KEILA_USER=" + input.adminEmail,
    "KEILA_PASSWORD=" + input.adminPassword,
    "USER_CONTENT_DIR=/opt/app/uploads",
    "DISABLE_REGISTRATION=true",
  ];
  // Keila refuses to start without a system mailer. Left empty, a placeholder is set
  // so the app starts; system emails then fail until real SMTP details are filled in.
  const smtpHost = input.smtpHost || "localhost";
  env.push(
    "MAILER_TYPE=smtp",
    "MAILER_SMTP_HOST=" + smtpHost,
    "MAILER_SMTP_PORT=" + input.smtpPort,
    "MAILER_SMTP_FROM_EMAIL=" + (input.smtpFrom || input.adminEmail),
  );
  if (input.smtpUser) env.push("MAILER_SMTP_USER=" + input.smtpUser);
  if (input.smtpPassword) env.push("MAILER_SMTP_PASSWORD=" + input.smtpPassword);
  else env.push("MAILER_SMTP_AUTH_METHOD=none");
  app.env = env.join("\n");
  app.mounts = [{ name: "uploads", mountPath: "/opt/app/uploads", sizeGB: 2 }];
  services.push({ type: "app", data: app });
  return { services };
}
