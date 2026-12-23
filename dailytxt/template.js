// DailyTxT: Encrypted diary.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    // 32 bytes in base64: 43 characters and one "=".
    "SECRET_TOKEN=" + ctx.randomString(43) + "=",
    "ADMIN_PASSWORD=" + input.adminPassword,
    "ALLOW_REGISTRATION=true",
    "LOGOUT_AFTER_DAYS=40",
  ].join("\n");
  app.mounts = [{ name: "data", mountPath: "/data", sizeGB: 2 }];
  return { services: [{ type: "app", data: app }] };
}
