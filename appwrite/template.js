// Appwrite: backend for web and mobile apps.
// Follows Appwrite's own docker-compose.yml and .env for the combined topology
// with MariaDB. A small router stands in for Traefik in front of the API,
// realtime and console. The workers that need Docker (builds, functions,
// sites) have no place here and are left out.
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const url = ctx.url(name);
  const db = name + "-db";
  const redis = name + "-redis";
  const clickhouse = name + "-clickhouse";
  const geo = name + "-geo";
  const api = name + "-api";
  const realtime = name + "-realtime";
  const consoleName = name + "-console";
  const ref = (service, key) => "${" + service + "." + key + "}";
  // The secrets are documented as hexadecimal.
  const hex = (n) => ctx.randomString(n).split("").map((c) => "0123456789abcdef"[c.charCodeAt(0) % 16]).join("");
  const version = input.image.split(":").pop();
  const usagePass = ctx.randomString(32);
  const usageDsn = "http://appwrite:" + usagePass + "@" + clickhouse + ":8123/appwrite";
  const geoSecret = ctx.randomString(40);
  const services = [];

  services.push({ type: "mariadb", data: { serviceName: db, version: "11.4", databaseName: "appwrite", storageGB: 10 } });
  services.push({ type: "redis", data: { serviceName: redis, version: "7.4" } });

  // Usage statistics and execution logs.
  const ch = { serviceName: clickhouse, image: input.clickhouseImage };
  ch.env = [
    "CLICKHOUSE_DB=appwrite",
    "CLICKHOUSE_USER=appwrite",
    "CLICKHOUSE_PASSWORD=" + usagePass,
    "CLICKHOUSE_DEFAULT_ACCESS_MANAGEMENT=1",
    "CLICKHOUSE_ALWAYS_RUN_INITDB_SCRIPTS=1",
  ].join("\n");
  ch.mounts = [{ name: "data", mountPath: "/var/lib/clickhouse", sizeGB: 10 }];
  ch.files = [
    { path: "/etc/clickhouse-server/config.d/appwrite.xml", content: CLICKHOUSE_CONFIG },
    { path: "/docker-entrypoint-initdb.d/clickhouse-init.sh", content: CLICKHOUSE_INIT },
  ];
  services.push({ type: "app", data: ch });

  const g = { serviceName: geo, image: input.geoImage };
  g.env = "GEO_SECRET=" + geoSecret;
  services.push({ type: "app", data: g });

  // What every Appwrite process reads. Each one takes the part it needs.
  const s3 = input.storage === "s3";
  const common = [
    "_APP_ENV=production",
    "_APP_EDITION=self-hosted",
    "_APP_LOCALE=en",
    "_APP_WORKER_PER_CORE=2",
    "_APP_MEMORY_LIMIT=512M",
    "_APP_OPTIONS_ABUSE=enabled",
    "_APP_OPTIONS_FORCE_HTTPS=disabled",
    "_APP_OPTIONS_ROUTER_FORCE_HTTPS=disabled",
    "_APP_OPTIONS_ROUTER_PROTECTION=disabled",
    "_APP_ROUTER_AUTO_CERTIFICATES=disabled",
    "_APP_OPENSSL_KEY_V1=" + ctx.randomString(64),
    "_APP_OPENSSL_KEY_CURRENT=1",
    "_APP_OPENSSL_KEY_OLDEST=1",
    "_APP_NOTIFICATIONS_TRACKING_SECRET=" + ctx.randomString(64),
    "_APP_DOMAIN=" + domain,
    "_APP_DOMAIN_TARGET_CNAME=" + domain,
    "_APP_CONSOLE_DOMAIN=" + domain,
    "_APP_CONSOLE_URL=" + url,
    "_APP_CONSOLE_WHITELIST_ROOT=enabled",
    "_APP_CONSOLE_SESSION_ALERTS=disabled",
    "_APP_TRUSTED_HEADERS=x-forwarded-for",
    "_APP_PWNED_PASSWORDS_DSN=none://localhost",
    "_APP_SYSTEM_EMAIL_NAME=Appwrite",
    "_APP_SYSTEM_EMAIL_ADDRESS=" + input.smtpFrom,
    "_APP_SMTP_HOST=" + input.smtpHost,
    "_APP_SMTP_PORT=" + input.smtpPort,
    "_APP_SMTP_SECURE=" + (input.smtpSecure === "none" ? "" : input.smtpSecure),
    "_APP_SMTP_USERNAME=" + input.smtpUser,
    "_APP_SMTP_PASSWORD=" + input.smtpPassword,
    "_APP_REDIS_HOST=" + ref(redis, "host"),
    "_APP_REDIS_PORT=" + ref(redis, "port"),
    "_APP_REDIS_USER=",
    "_APP_REDIS_PASS=" + ref(redis, "password"),
    "_APP_DB_ADAPTER=mariadb",
    "_APP_DB_HOST=" + ref(db, "host"),
    "_APP_DB_PORT=" + ref(db, "port"),
    "_APP_DB_SCHEMA=" + ref(db, "database"),
    "_APP_DB_USER=" + ref(db, "user"),
    "_APP_DB_PASS=" + ref(db, "password"),
    "_APP_DOCUMENTSDB=disabled",
    "_APP_VECTORSDB=disabled",
    "_APP_EMBEDDING=disabled",
    "_APP_USAGE_STATS=enabled",
    "_APP_USAGE_PASS=" + usagePass,
    "_APP_CONNECTIONS_DB_USAGE=" + usageDsn,
    "_APP_CONNECTIONS_DB_EXECUTIONS=" + usageDsn,
    "_APP_GEO_ENDPOINT=http://" + geo + "/v1",
    "_APP_GEO_SECRET=" + geoSecret,
    "_APP_MIGRATION_HOST=" + api,
    "_APP_JOBS_ENDPOINT=http://" + api,
    "_APP_JOBS_SECRET=" + hex(64),
    "_APP_EXECUTOR_SECRET=" + ctx.randomString(64),
    "_APP_STORAGE_DEVICE=" + input.storage,
    "_APP_STORAGE_LIMIT=30000000",
    "_APP_STORAGE_PREVIEW_LIMIT=20000000",
    "_APP_STORAGE_ANTIVIRUS=disabled",
    "_APP_LOGGING_FORMAT=pretty",
  ];
  if (s3) {
    common.push(
      "_APP_STORAGE_S3_ENDPOINT=" + input.s3Endpoint,
      "_APP_STORAGE_S3_REGION=" + input.s3Region,
      "_APP_STORAGE_S3_BUCKET=" + input.s3Bucket,
      "_APP_STORAGE_S3_ACCESS_KEY=" + input.s3AccessKey,
      "_APP_STORAGE_S3_SECRET=" + input.s3Secret,
    );
  }
  const envOf = (extra) => common.concat(extra || []).join("\n");

  // The API, with the combined worker beside it in the same container: both
  // read and write the uploaded files, and a volume belongs to one service.
  const a = { serviceName: api, image: input.image };
  a.command =
    "(while true; do _APP_WORKERS_NUM=1 _APP_WORKER_MAX_COROUTINES=84 php /usr/src/code/app/worker.php all; sleep 5; done) & " +
    "exec php /usr/src/code/app/http.php";
  a.env = envOf();
  // With a bucket, uploads, imports, videos and previews all go to it.
  if (!s3) {
    a.mounts = [
      { name: "uploads", mountPath: "/storage/uploads", sizeGB: 10 },
      { name: "videos", mountPath: "/storage/videos", sizeGB: 5 },
      { name: "imports", mountPath: "/storage/imports", sizeGB: 2 },
      { name: "cache", mountPath: "/storage/cache", sizeGB: 2 },
    ];
  }
  services.push({ type: "app", data: a });

  const rt = { serviceName: realtime, image: input.image, command: "exec realtime" };
  rt.env = envOf();
  services.push({ type: "app", data: rt });

  services.push({ type: "app", data: { serviceName: name + "-scheduler", image: input.image, command: "exec schedule", env: envOf(["_APP_WORKER_MAX_COROUTINES=8"]) } });
  services.push({ type: "app", data: { serviceName: name + "-maintenance", image: input.image, command: "exec maintenance", env: envOf() } });
  services.push({ type: "app", data: { serviceName: name + "-interval", image: input.image, command: "exec interval", env: envOf() } });
  services.push({ type: "app", data: { serviceName: name + "-executions", image: input.image + "-worker-executions", env: envOf(["_APP_VERSION=" + version]) } });
  services.push({ type: "app", data: { serviceName: name + "-mails", image: input.image + "-worker-mails", env: envOf(["_APP_VERSION=" + version, "_APP_WORKER_MAX_COROUTINES=6"]) } });

  const con = { serviceName: consoleName, image: input.consoleImage };
  con.env = [
    "VITE_CONSOLE_PROFILE=self-hosted",
    "VITE_APPWRITE_VERSION=" + version,
    "APPWRITE_ENDPOINT_SAME_ORIGIN=true",
  ].join("\n");
  services.push({ type: "app", data: con });

  // The address: the same routes Appwrite's Traefik labels set up.
  const caddyfile = [
    "{",
    "\tadmin off",
    "\tauto_https off",
    "\tservers {",
    "\t\ttrusted_proxies static private_ranges",
    "\t}",
    "}",
    "",
    ":80 {",
    "\t@hosted header_regexp X-Appwrite-Hostname .+",
    "\thandle /v1/realtime* {",
    "\t\treverse_proxy " + realtime + ":80",
    "\t}",
    "\thandle /v1* {",
    "\t\treverse_proxy " + api + ":80",
    "\t}",
    "\thandle /.well-known* {",
    "\t\treverse_proxy " + api + ":80",
    "\t}",
    "\thandle @hosted {",
    "\t\treverse_proxy " + api + ":80",
    "\t}",
    "\thandle {",
    "\t\treverse_proxy " + consoleName + ":3000",
    "\t}",
    "}",
    "",
  ].join("\n");
  const router = { serviceName: name, image: input.routerImage, port: 80 };
  router.files = [{ path: "/etc/caddy/Caddyfile", content: caddyfile }];
  services.push({ type: "app", data: router });

  return { services };
}

// clickhouse-config.xml and clickhouse-init.sh from Appwrite's repository.
const CLICKHOUSE_CONFIG = `<?xml version="1.0"?>
<clickhouse>
    <asynchronous_metric_log remove="1"/>
    <metric_log remove="1"/>
    <histogram_metric_log remove="1"/>
    <query_metric_log remove="1"/>
    <processors_profile_log remove="1"/>
    <trace_log remove="1"/>
    <text_log remove="1"/>
    <asynchronous_insert_log><ttl>event_date + INTERVAL 3 DAY DELETE</ttl></asynchronous_insert_log>
    <query_log><ttl>event_date + INTERVAL 7 DAY DELETE</ttl></query_log>
    <query_views_log><ttl>event_date + INTERVAL 7 DAY DELETE</ttl></query_views_log>
    <query_thread_log><ttl>event_date + INTERVAL 7 DAY DELETE</ttl></query_thread_log>
    <part_log><ttl>event_date + INTERVAL 7 DAY DELETE</ttl></part_log>
    <background_schedule_pool_log><ttl>event_date + INTERVAL 7 DAY DELETE</ttl></background_schedule_pool_log>
    <error_log><ttl>event_date + INTERVAL 14 DAY DELETE</ttl></error_log>
</clickhouse>
`;

const CLICKHOUSE_INIT = `#!/bin/bash
# The ClickHouse entrypoint sources this file, so a subshell keeps these options out of it.
(
  set -euo pipefail

  client() {
    clickhouse-client --host 127.0.0.1 --user "$CLICKHOUSE_USER" --password "$CLICKHOUSE_PASSWORD" "$@"
  }

  client --query 'SYSTEM FLUSH LOGS'

  client --format TSVRaw <<'SQL' | client --multiquery
SELECT concat('ALTER TABLE system.', stale.name, ' MODIFY TTL ', if(active.name = '', 'event_date + INTERVAL 7 DAY DELETE', splitByString(' SETTINGS ', splitByString(' TTL ', active.engine_full)[2])[1]), ';')
FROM (
  SELECT name, splitByChar('_', name)[-1] AS suffix, arrayStringConcat(arrayPopBack(splitByChar('_', name)), '_') AS log
  FROM system.tables
  WHERE database = 'system'
    AND position(engine_full, ' TTL ') = 0
    AND endsWith(engine, 'MergeTree')
    AND name IN (SELECT table FROM system.columns WHERE database = 'system' AND name = 'event_date' AND type = 'Date')
) AS stale
LEFT JOIN system.tables AS active
  ON active.database = 'system'
  AND active.name = stale.log
  AND position(active.engine_full, ' TTL ') > 0
WHERE (endsWith(stale.log, '_log') AND toUInt64OrNull(stale.suffix) IS NOT NULL)
  OR stale.name IN ('asynchronous_metric_log', 'metric_log', 'histogram_metric_log', 'query_metric_log', 'processors_profile_log', 'trace_log', 'text_log')
SQL
)
`;
