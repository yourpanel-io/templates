// Home Assistant: Home automation with local control.
export function generate(input, ctx) {
  const name = input.serviceName;
  const services = [];
  // Behind the panel's proxy Home Assistant refuses forwarded requests unless the proxy is trusted.
  const config = [
    "default_config:",
    "",
    "automation: !include automations.yaml",
    "script: !include scripts.yaml",
    "scene: !include scenes.yaml",
    "",
    "http:",
    "  use_x_forwarded_for: true",
    "  trusted_proxies:",
    "    - 10.0.0.0/8",
    "    - 172.16.0.0/12",
    "    - 192.168.0.0/16",
    "    - 100.64.0.0/10",
  ];
  const app = { serviceName: name, image: input.image, port: 8123 };
  app.env = ["TZ=" + input.timezone].join("\n");
  app.command = "if [ ! -f /config/configuration.yaml ]; then printf '%s\\n' " +
    config.map((l) => "'" + l + "'").join(" ") +
    " > /config/configuration.yaml; printf '[]\\n' > /config/automations.yaml; touch /config/scripts.yaml /config/scenes.yaml; fi; exec /init";
  app.mounts = [{ name: "config", mountPath: "/config", sizeGB: 5 }];
  services.push({ type: "app", data: app });
  return { services };
}
