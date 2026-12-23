// Apache Superset: Dashboards and data exploration.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (service, key) => "${" + service + "." + key + "}";
  const app = { serviceName: name, image: input.image, port: 8088 };
  app.env = [
    "SUPERSET_SECRET_KEY=" + ctx.randomString(48),
    "SUPERSET__SQLALCHEMY_DATABASE_URI=postgresql+psycopg2://" + ref(db, "user") + ":" + ref(db, "password") + "@" + ref(db, "host") + ":" + ref(db, "port") + "/" + ref(db, "database"),
    "SUPERSET_CONFIG_PATH=/app/superset_home/superset_config.py",
    "PYTHONPATH=/app/pythonpath:/app/superset_home/drivers",
    "ADMIN_EMAIL=" + input.adminEmail,
    "ADMIN_PASSWORD=" + input.adminPassword,
  ].join("\n");
  // The image carries no Postgres driver: it is fetched once, onto the volume.
  app.command = [
    "set -e",
    "H=/app/superset_home",
    "[ -d $H/drivers/psycopg2 ] || uv pip install --python /app/.venv/bin/python --target $H/drivers psycopg2-binary==2.9.9",
    "[ -f $H/superset_config.py ] || echo 'ENABLE_PROXY_FIX = True' > $H/superset_config.py",
    "superset db upgrade",
    "superset fab create-admin --username admin --firstname Admin --lastname User --email \"$ADMIN_EMAIL\" --password \"$ADMIN_PASSWORD\" || true",
    "superset init",
    "exec /app/docker/entrypoints/run-server.sh",
  ].join("\n");
  app.mounts = [{ name: "home", mountPath: "/app/superset_home", sizeGB: 2 }];
  return {
    services: [
      { type: "postgres", data: { serviceName: db, version: "16" } },
      { type: "app", data: app },
    ],
  };
}
