// Plane: project tracking for software teams.
//
// The parts of Plane's own compose file: three web front ends (web, space,
// admin), the live server for collaborative pages, the API with its Celery
// worker and scheduler, Postgres, Redis, RabbitMQ and S3-compatible storage
// for uploads. One proxy, named after the service, is the only part with an
// address; it routes each path to the part that serves it.
export function generate(input, ctx) {
  const name = input.serviceName;
  const tag = input.version;
  const n = (part) => name + "-" + part;
  const db = n("db");
  const redis = n("redis");
  const mq = n("mq");
  const minio = n("minio");
  const ref = (service, key) => "${" + service + "." + key + "}";
  const url = ctx.url(name);
  const bucket = "uploads";
  const fileSizeLimit = input.uploadLimitMB * 1024 * 1024;

  const mqUser = "plane";
  const mqPassword = ctx.randomPassword(32);
  const mqVhost = "plane";
  const storageKey = ctx.randomString(20);
  const storageSecret = ctx.randomString(40);
  const liveSecret = ctx.randomString(64);

  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "17" } });
  services.push({ type: "redis", data: { serviceName: redis, version: "7.4" } });

  // The message queue for the background workers.
  const queue = { serviceName: mq, image: input.queueImage };
  queue.env = [
    "RABBITMQ_DEFAULT_USER=" + mqUser,
    "RABBITMQ_DEFAULT_PASS=" + mqPassword,
    "RABBITMQ_DEFAULT_VHOST=" + mqVhost,
    // A fixed node name keeps the same data folder when the pod's name changes.
    "RABBITMQ_NODENAME=rabbit@localhost",
  ].join("\n");
  queue.mounts = [{ name: "data", mountPath: "/var/lib/rabbitmq", sizeGB: 2 }];
  services.push({ type: "app", data: queue });

  // Storage for attachments and images; the API creates the bucket.
  const storage = { serviceName: minio, image: input.storageImage };
  storage.env = [
    "MINIO_ROOT_USER=" + storageKey,
    "MINIO_ROOT_PASSWORD=" + storageSecret,
  ].join("\n");
  storage.command = "exec /usr/bin/docker-entrypoint.sh server /export --console-address :9090";
  storage.mounts = [{ name: "uploads", mountPath: "/export", sizeGB: 10 }];
  services.push({ type: "app", data: storage });

  // What the API, the worker and the scheduler share.
  const backendEnv = [
    "WEB_URL=" + url,
    "CORS_ALLOWED_ORIGINS=" + url,
    "DEBUG=0",
    "SECRET_KEY=" + ctx.randomString(64),
    "LIVE_SERVER_SECRET_KEY=" + liveSecret,
    "DATABASE_URL=" + ref(db, "url"),
    "REDIS_URL=" + ref(redis, "url"),
    "AMQP_URL=amqp://" + mqUser + ":" + mqPassword + "@" + mq + ":5672/" + mqVhost,
    "USE_MINIO=1",
    "AWS_REGION=",
    "AWS_ACCESS_KEY_ID=" + storageKey,
    "AWS_SECRET_ACCESS_KEY=" + storageSecret,
    "AWS_S3_ENDPOINT_URL=http://" + minio + ":9000",
    "AWS_S3_BUCKET_NAME=" + bucket,
    // Browsers reach the storage through the proxy, over https.
    "MINIO_ENDPOINT_SSL=1",
    "FILE_SIZE_LIMIT=" + fileSizeLimit,
    "GUNICORN_WORKERS=1",
    "API_KEY_RATE_LIMIT=60/minute",
    "AUTHENTICATION_RATE_LIMIT=10/minute",
    // The panel's router and this template's proxy.
    "NUM_PROXIES=2",
  ].join("\n");
  const backend = "makeplane/plane-backend:" + tag;

  // Plane runs migrations in a separate one-time container; here the API
  // runs them before it starts. The worker and the scheduler wait for them.
  const api = { serviceName: n("api"), image: backend, env: backendEnv };
  api.command = "./bin/docker-entrypoint-migrator.sh && exec ./bin/docker-entrypoint-api.sh";
  services.push({ type: "app", data: api });

  const worker = { serviceName: n("worker"), image: backend, env: backendEnv };
  worker.command = "exec ./bin/docker-entrypoint-worker.sh";
  services.push({ type: "app", data: worker });

  const beat = { serviceName: n("beat"), image: backend, env: backendEnv };
  beat.command = "exec ./bin/docker-entrypoint-beat.sh";
  services.push({ type: "app", data: beat });

  services.push({ type: "app", data: {
    serviceName: n("web"),
    image: "makeplane/plane-frontend:" + tag,
    env: "WEB_ASSET_RATE_LIMIT=3000",
  } });
  services.push({ type: "app", data: {
    serviceName: n("space"),
    image: "makeplane/plane-space:" + tag,
  } });
  services.push({ type: "app", data: {
    serviceName: n("admin"),
    image: "makeplane/plane-admin:" + tag,
    env: "ADMIN_ASSET_RATE_LIMIT=3000",
  } });
  services.push({ type: "app", data: {
    serviceName: n("live"),
    image: "makeplane/plane-live:" + tag,
    env: [
      "API_BASE_URL=http://" + n("api") + ":8000",
      "LIVE_SERVER_SECRET_KEY=" + liveSecret,
      "REDIS_URL=" + ref(redis, "url"),
    ].join("\n"),
  } });

  // Plane's own proxy image with its routes pointed at this plan's services.
  // The panel's router ends https in front of it, so it listens on plain http.
  const caddyfile = [
    "{",
    "\tauto_https off",
    "\tservers {",
    "\t\tmax_header_size 25MB",
    "\t\tclient_ip_headers X-Forwarded-For X-Real-IP",
    "\t\ttrusted_proxies static private_ranges",
    "\t}",
    "}",
    "",
    ":80 {",
    "\trequest_body {",
    "\t\tmax_size " + fileSizeLimit,
    "\t}",
    "",
    "\tredir /spaces /spaces/ permanent",
    "\treverse_proxy /spaces/* " + n("space") + ":3000",
    "",
    "\tredir /god-mode /god-mode/ permanent",
    "\treverse_proxy /god-mode/* " + n("admin") + ":3000",
    "",
    "\treverse_proxy /live/* " + n("live") + ":3000",
    "",
    "\treverse_proxy /api/* " + n("api") + ":8000",
    "\treverse_proxy /auth/* " + n("api") + ":8000",
    "\treverse_proxy /static/* " + n("api") + ":8000",
    "",
    "\treverse_proxy /" + bucket + "/* " + minio + ":9000",
    "\treverse_proxy /" + bucket + " " + minio + ":9000",
    "",
    "\treverse_proxy /* " + n("web") + ":3000",
    "}",
    "",
  ].join("\n");
  const proxy = { serviceName: name, image: "makeplane/plane-proxy:" + tag, port: 80 };
  proxy.files = [{ path: "/etc/caddy/Caddyfile", content: caddyfile }];
  services.push({ type: "app", data: proxy });

  return { services };
}
