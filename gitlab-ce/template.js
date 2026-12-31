// GitLab CE: Git hosting with CI/CD.
export function generate(input, ctx) {
  const name = input.serviceName;
  const url = ctx.url(name);
  const services = [];
  const config = [
    "external_url '" + url + "'",
    "nginx['listen_port'] = 80",
    "nginx['listen_https'] = false",
    "nginx['proxy_set_headers'] = { 'X-Forwarded-Proto' => 'https', 'X-Forwarded-Ssl' => 'on' }",
    "nginx['real_ip_trusted_addresses'] = ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '100.64.0.0/10']",
    "nginx['real_ip_header'] = 'X-Forwarded-For'",
    "nginx['real_ip_recursive'] = 'on'",
    "letsencrypt['enable'] = false",
    "prometheus_monitoring['enable'] = false",
    "puma['worker_processes'] = 2",
    "sidekiq['concurrency'] = 10",
  ];
  const app = { serviceName: name, image: input.image, port: 80 };
  app.env = [
    "GITLAB_OMNIBUS_CONFIG=" + config.join("; "),
    "GITLAB_ROOT_PASSWORD=" + input.rootPassword,
  ].join("\n");
  app.mounts = [
    { name: "config", mountPath: "/etc/gitlab", sizeGB: 1 },
    { name: "logs", mountPath: "/var/log/gitlab", sizeGB: 5 },
    { name: "data", mountPath: "/var/opt/gitlab", sizeGB: 30 },
  ];
  services.push({ type: "app", data: app });
  return { services };
}
