// Documenso: Document signing.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "16" } });
  const app = { serviceName: name, image: input.image, port: 3000 };
  app.env = [
    "PORT=3000",
    "NEXTAUTH_SECRET=" + ctx.randomString(48),
    "NEXT_PRIVATE_ENCRYPTION_KEY=" + ctx.randomString(48),
    "NEXT_PRIVATE_ENCRYPTION_SECONDARY_KEY=" + ctx.randomString(48),
    "NEXT_PUBLIC_WEBAPP_URL=" + ctx.url(name),
    "NEXT_PRIVATE_INTERNAL_WEBAPP_URL=http://localhost:3000",
    "NEXT_PRIVATE_DATABASE_URL=" + ref("url"),
    "NEXT_PRIVATE_DIRECT_DATABASE_URL=" + ref("url"),
    "NEXT_PUBLIC_UPLOAD_TRANSPORT=database",
    "NEXT_PRIVATE_SMTP_TRANSPORT=smtp-auth",
    "NEXT_PRIVATE_SMTP_HOST=" + input.smtpHost,
    "NEXT_PRIVATE_SMTP_PORT=" + input.smtpPort,
    "NEXT_PRIVATE_SMTP_USERNAME=" + input.smtpUser,
    "NEXT_PRIVATE_SMTP_PASSWORD=" + input.smtpPassword,
    "NEXT_PRIVATE_SMTP_FROM_NAME=Documenso",
    "NEXT_PRIVATE_SMTP_FROM_ADDRESS=" + input.smtpFrom,
    "NEXT_PRIVATE_SIGNING_LOCAL_FILE_PATH=/home/nodejs/cert.p12",
    "NEXT_PRIVATE_SIGNING_PASSPHRASE=" + ctx.randomString(32),
  ].join("\n");
  // The signing certificate: a self-signed one, made once and kept on the volume.
  app.command = [
    "C=/home/nodejs/cert.p12",
    "if [ ! -f $C ]; then",
    "  cd /tmp",
    "  openssl req -x509 -newkey rsa:2048 -nodes -keyout key.pem -out crt.pem -days 3650 -subj /CN=Documenso",
    "  openssl pkcs12 -export -out $C -inkey key.pem -in crt.pem -password env:NEXT_PRIVATE_SIGNING_PASSPHRASE",
    "  rm -f key.pem crt.pem",
    "  cd /app/apps/remix",
    "fi",
    "exec sh start.sh",
  ].join("\n");
  app.mounts = [{ name: "certificate", mountPath: "/home/nodejs", sizeGB: 1 }];
  services.push({ type: "app", data: app });
  return { services };
}
