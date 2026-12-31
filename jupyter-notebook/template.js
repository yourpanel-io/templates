// Jupyter Notebook: Notebooks for code, data and charts.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  const app = { serviceName: name, image: input.image, port: 8888 };
  app.env = [
    "JUPYTER_TOKEN=" + input.token,
    "DOCKER_STACKS_JUPYTER_CMD=notebook",
  ].join("\n");
  app.mounts = [{ name: "home", mountPath: "/home/jovyan", sizeGB: 10 }];
  services.push({ type: "app", data: app });
  return { services };
}
