// Appsmith: Internal tools builder.
export function generate(input, ctx) {
  const name = input.serviceName;
  const app = { serviceName: name, image: input.image, port: 80 };
  app.mounts = [
    { name: "stacks", mountPath: "/appsmith-stacks", sizeGB: 10 },
  ];
  return { services: [{ type: "app", data: app }] };
}
