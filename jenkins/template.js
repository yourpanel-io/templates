// Jenkins: Automation and CI server.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "JAVA_OPTS=-Djava.awt.headless=true",
  ].join("\n");
  app.mounts = [{ name: "home", mountPath: "/var/jenkins_home", sizeGB: input.disk }];
  return { services: [{ type: "app", data: app }] };
}
