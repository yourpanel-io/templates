// Supabase: Postgres with auth, instant APIs, realtime, storage and edge functions.
//
// Follows the official self-hosting setup of release self-hosted/v0.8.7
// (supabase/supabase, docker/): docker-compose.yml with the Kong gateway of
// docker-compose.kong.yml. The configuration files at the end of this script
// are the ones from docker/volumes, with the service names of this plan put in.
// Left out: imgproxy (it reads the storage volume, which a second service can't
// mount), and the logs stack (Vector reads the Docker socket).
export function generate(input, ctx) {
  const name = input.serviceName;
  const n = {
    db: name + "-db",
    meta: name + "-meta",
    auth: name + "-auth",
    rest: name + "-rest",
    realtime: name + "-realtime",
    storage: name + "-storage",
    functions: name + "-functions",
    pooler: name + "-pooler",
    studio: name + "-studio",
  };
  const publicUrl = ctx.url(name);
  const siteUrl = input.siteUrl || publicUrl;

  // Secrets, as utils/generate-keys.sh makes them.
  const postgresPassword = ctx.randomPassword(32);
  const jwtSecret = ctx.randomString(48);
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + 10 * 365 * 24 * 3600;
  const anonKey = signJwt({ role: "anon", iss: "supabase", iat: iat, exp: exp }, jwtSecret);
  const serviceKey = signJwt({ role: "service_role", iss: "supabase", iat: iat, exp: exp }, jwtSecret);
  const secretKeyBase = ctx.randomString(64);
  const realtimeEncKey = ctx.randomString(16); // exactly 16 characters
  const vaultEncKey = ctx.randomString(32); // exactly 32 characters
  const pgMetaCryptoKey = ctx.randomString(32);
  const jwtExpiry = "3600";
  const dbUrl = (user, database) =>
    "postgres://" + user + ":" + postgresPassword + "@" + n.db + ":5432/" + (database || "postgres");

  const services = [];
  const app = (data) => services.push({ type: "app", data: data });

  // Postgres, with Supabase's extensions and its own first-start scripts.
  app({
    serviceName: n.db,
    image: input.dbImage,
    command: "exec docker-entrypoint.sh postgres -c config_file=/etc/postgresql/postgresql.conf -c log_min_messages=fatal",
    env: [
      "POSTGRES_HOST=/var/run/postgresql",
      "PGPORT=5432",
      "POSTGRES_PORT=5432",
      "PGPASSWORD=" + postgresPassword,
      "POSTGRES_PASSWORD=" + postgresPassword,
      "PGDATABASE=postgres",
      "POSTGRES_DB=postgres",
      "JWT_EXP=" + jwtExpiry,
    ].join("\n"),
    files: [
      { path: "/docker-entrypoint-initdb.d/migrations/99-realtime.sql", content: DB_REALTIME_SQL },
      { path: "/docker-entrypoint-initdb.d/init-scripts/98-webhooks.sql", content: DB_WEBHOOKS_SQL },
      { path: "/docker-entrypoint-initdb.d/init-scripts/99-roles.sql", content: DB_ROLES_SQL },
      { path: "/docker-entrypoint-initdb.d/init-scripts/99-jwt.sql", content: DB_JWT_SQL },
      { path: "/docker-entrypoint-initdb.d/migrations/97-_supabase.sql", content: DB_SUPABASE_SQL },
      { path: "/docker-entrypoint-initdb.d/migrations/99-logs.sql", content: DB_LOGS_SQL },
      { path: "/docker-entrypoint-initdb.d/migrations/99-pooler.sql", content: DB_POOLER_SQL },
      { path: "/docker-entrypoint-initdb.d/migrations/99-privileges.sql", content: DB_PRIVILEGES_SQL },
    ],
    mounts: [
      // The data folder is /var/lib/postgresql/data, inside this volume.
      { name: "data", mountPath: "/var/lib/postgresql", sizeGB: input.databaseSizeGB },
      // Holds the pgsodium root key: keep it with the data.
      { name: "config", mountPath: "/etc/postgresql-custom", sizeGB: 1 },
    ],
  });

  app({
    serviceName: n.meta,
    image: input.metaImage,
    env: [
      "PG_META_PORT=8080",
      "PG_META_DB_HOST=" + n.db,
      "PG_META_DB_PORT=5432",
      "PG_META_DB_NAME=postgres",
      "PG_META_DB_USER=postgres",
      "PG_META_DB_PASSWORD=" + postgresPassword,
      "CRYPTO_KEY=" + pgMetaCryptoKey,
    ].join("\n"),
  });

  const smtp = input.smtp === true;
  const authEnv = [
    "GOTRUE_API_HOST=0.0.0.0",
    "GOTRUE_API_PORT=9999",
    "API_EXTERNAL_URL=" + publicUrl + "/auth/v1",
    "GOTRUE_DB_DRIVER=postgres",
    "GOTRUE_DB_DATABASE_URL=" + dbUrl("supabase_auth_admin"),
    "GOTRUE_DB_MAX_POOL_SIZE=10",
    "GOTRUE_DB_MAX_IDLE_POOL_SIZE=10",
    "GOTRUE_DB_CONN_MAX_IDLE_TIME=1s",
    "GOTRUE_SITE_URL=" + siteUrl,
    "GOTRUE_URI_ALLOW_LIST=" + (input.redirectUrls || ""),
    "GOTRUE_DISABLE_SIGNUP=" + (input.disableSignup === true),
    "GOTRUE_JWT_ADMIN_ROLES=service_role",
    "GOTRUE_JWT_AUD=authenticated",
    "GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated",
    "GOTRUE_JWT_EXP=" + jwtExpiry,
    "GOTRUE_JWT_SECRET=" + jwtSecret,
    "GOTRUE_JWT_ISSUER=" + publicUrl + "/auth/v1",
    "GOTRUE_EXTERNAL_EMAIL_ENABLED=true",
    "GOTRUE_EXTERNAL_ANONYMOUS_USERS_ENABLED=false",
    // Without a mail server nobody could confirm an address, so addresses are
    // taken as confirmed until one is set up.
    "GOTRUE_MAILER_AUTOCONFIRM=" + !smtp,
    "GOTRUE_MAILER_URLPATHS_INVITE=/auth/v1/verify",
    "GOTRUE_MAILER_URLPATHS_CONFIRMATION=/auth/v1/verify",
    "GOTRUE_MAILER_URLPATHS_RECOVERY=/auth/v1/verify",
    "GOTRUE_MAILER_URLPATHS_EMAIL_CHANGE=/auth/v1/verify",
    "GOTRUE_EXTERNAL_PHONE_ENABLED=false",
    "GOTRUE_SMS_AUTOCONFIRM=false",
  ];
  if (smtp) {
    authEnv.push(
      "GOTRUE_SMTP_ADMIN_EMAIL=" + input.smtpFrom,
      "GOTRUE_SMTP_HOST=" + input.smtpHost,
      "GOTRUE_SMTP_PORT=" + input.smtpPort,
      "GOTRUE_SMTP_USER=" + (input.smtpUser || ""),
      "GOTRUE_SMTP_PASS=" + (input.smtpPassword || ""),
      "GOTRUE_SMTP_SENDER_NAME=" + input.smtpSenderName
    );
  }
  app({ serviceName: n.auth, image: input.authImage, env: authEnv.join("\n") });

  app({
    serviceName: n.rest,
    image: input.restImage,
    env: [
      "PGRST_DB_URI=" + dbUrl("authenticator"),
      "PGRST_DB_SCHEMAS=public,graphql_public",
      "PGRST_DB_MAX_ROWS=1000",
      "PGRST_DB_EXTRA_SEARCH_PATH=public",
      "PGRST_DB_ANON_ROLE=anon",
      "PGRST_ADMIN_SERVER_PORT=3001",
      "PGRST_ADMIN_SERVER_HOST=localhost",
      "PGRST_JWT_SECRET=" + jwtSecret,
      "PGRST_APP_SETTINGS_JWT_EXP=" + jwtExpiry,
    ].join("\n"),
  });

  // Realtime takes its tenant from the first part of the host it is called by:
  // the gateway calls it by its service name, so that is the tenant's name.
  app({
    serviceName: n.realtime,
    image: input.realtimeImage,
    env: [
      "PORT=4000",
      "DB_HOST=" + n.db,
      "DB_PORT=5432",
      "DB_USER=supabase_admin",
      "DB_PASSWORD=" + postgresPassword,
      "DB_NAME=postgres",
      "DB_AFTER_CONNECT_QUERY=SET search_path TO _realtime",
      "DB_ENC_KEY=" + realtimeEncKey,
      "API_JWT_SECRET=" + jwtSecret,
      "SECRET_KEY_BASE=" + secretKeyBase,
      "METRICS_JWT_SECRET=" + jwtSecret,
      "RELEASE_COOKIE=" + ctx.randomString(56),
      "ERL_AFLAGS=-proto_dist inet_tcp",
      "GEN_RPC_SOCKET_IP=127.0.0.1",
      "CLUSTER_STRATEGIES=",
      "RLIMIT_NOFILE=10000",
      "APP_NAME=realtime",
      "SEED_SELF_HOST=true",
      "SELF_HOST_TENANT_NAME=" + n.realtime,
      "RUN_JANITOR=true",
      "DISABLE_HEALTHCHECK_LOGGING=true",
    ].join("\n"),
  });

  // Files are kept on a volume. Image transformations need imgproxy to read the
  // same volume, which a second service can't mount here, so they are off.
  app({
    serviceName: n.storage,
    image: input.storageImage,
    env: [
      "ANON_KEY=" + anonKey,
      "SERVICE_KEY=" + serviceKey,
      "AUTH_JWT_SECRET=" + jwtSecret,
      "DATABASE_URL=" + dbUrl("supabase_storage_admin"),
      "STORAGE_PUBLIC_URL=" + publicUrl,
      "REQUEST_ALLOW_X_FORWARDED_PATH=true",
      "FILE_SIZE_LIMIT=52428800",
      "UPLOAD_SIGNED_URL_EXPIRATION_TIME=7200",
      "STORAGE_BACKEND=file",
      "GLOBAL_S3_BUCKET=stub",
      "FILE_STORAGE_BACKEND_PATH=/var/lib/storage",
      "TENANT_ID=stub",
      "REGION=stub",
      "ENABLE_IMAGE_TRANSFORMATION=false",
      "S3_PROTOCOL_ACCESS_KEY_ID=" + ctx.randomString(32),
      "S3_PROTOCOL_ACCESS_KEY_SECRET=" + ctx.randomString(64),
    ].join("\n"),
    mounts: [{ name: "files", mountPath: "/var/lib/storage", sizeGB: input.storageSizeGB }],
  });

  // Edge functions live on a volume, one folder per function. The main and
  // hello functions come with the template; main is brought up to date on every
  // start, hello only when it is not there.
  const fnSrc = "/usr/local/share/supabase/functions";
  const fnDir = "/home/deno/functions";
  app({
    serviceName: n.functions,
    image: input.functionsImage,
    command: [
      "mkdir -p " + fnDir + "/main",
      "cp -R " + fnSrc + "/main/. " + fnDir + "/main/",
      "if [ ! -e " + fnDir + "/hello ]; then cp -R " + fnSrc + "/hello " + fnDir + "/hello; fi",
      "if [ ! -e " + fnDir + "/deno.jsonc ]; then cp " + fnSrc + "/deno.jsonc " + fnDir + "/deno.jsonc; fi",
      "exec edge-runtime start --user-worker-request-idle-timeout 150000 --event-worker " + fnDir + "/main/events --main-service " + fnDir + "/main",
    ].join(" && "),
    env: [
      "JWT_SECRET=" + jwtSecret,
      "SUPABASE_URL=http://" + name + ":8000",
      "SUPABASE_PUBLIC_URL=" + publicUrl,
      "SUPABASE_ANON_KEY=" + anonKey,
      "SUPABASE_SERVICE_ROLE_KEY=" + serviceKey,
      'SUPABASE_PUBLISHABLE_KEYS={"default":""}',
      'SUPABASE_SECRET_KEYS={"default":""}',
      "SUPABASE_DB_URL=" + dbUrl("postgres"),
      "VERIFY_JWT=" + (input.functionsVerifyJwt === true),
    ].join("\n"),
    files: [
      { path: fnSrc + "/main/index.ts", content: FN_MAIN_INDEX_TS },
      { path: fnSrc + "/main/logging.ts", content: FN_MAIN_LOGGING_TS },
      { path: fnSrc + "/main/memory-pressure.ts", content: FN_MAIN_MEMORY_PRESSURE_TS },
      { path: fnSrc + "/main/metrics.ts", content: FN_MAIN_METRICS_TS },
      { path: fnSrc + "/main/events/index.ts", content: FN_MAIN_EVENTS_INDEX_TS },
      { path: fnSrc + "/hello/index.ts", content: FN_HELLO_INDEX_TS },
      { path: fnSrc + "/deno.jsonc", content: FN_DENO_JSONC },
    ],
    mounts: [
      { name: "functions", mountPath: fnDir, sizeGB: 1 },
      { name: "deno-cache", mountPath: "/root/.cache/deno", sizeGB: 1 },
    ],
  });

  // Supavisor, the connection pooler, for apps of this project: session mode on
  // port 5432 and transaction mode on 6543, as user postgres.<tenant>.
  if (input.pooler === true) {
    app({
      serviceName: n.pooler,
      image: input.poolerImage,
      command: '/app/bin/migrate && /app/bin/supavisor eval "$(cat /etc/pooler/pooler.exs)" && exec /usr/bin/tini -s -g -- /app/limits.sh /app/bin/server',
      env: [
        "PORT=4000",
        "POSTGRES_PORT=5432",
        "POSTGRES_HOST=" + n.db,
        "POSTGRES_DB=postgres",
        "POSTGRES_PASSWORD=" + postgresPassword,
        "DATABASE_URL=ecto://supabase_admin:" + postgresPassword + "@" + n.db + ":5432/_supabase",
        "CLUSTER_POSTGRES=true",
        "SECRET_KEY_BASE=" + secretKeyBase,
        "VAULT_ENC_KEY=" + vaultEncKey,
        "API_JWT_SECRET=" + jwtSecret,
        "METRICS_JWT_SECRET=" + jwtSecret,
        "REGION=local",
        "ERL_AFLAGS=-proto_dist inet_tcp",
        "POOLER_TENANT_ID=" + name,
        "POOLER_DEFAULT_POOL_SIZE=20",
        "POOLER_MAX_CLIENT_CONN=100",
        "POOLER_POOL_MODE=transaction",
        "DB_POOL_SIZE=5",
      ].join("\n"),
      files: [{ path: "/etc/pooler/pooler.exs", content: POOLER_EXS }],
    });
  }

  app({
    serviceName: n.studio,
    image: input.studioImage,
    env: [
      "HOSTNAME=0.0.0.0",
      "STUDIO_PG_META_URL=http://" + n.meta + ":8080",
      "POSTGRES_PORT=5432",
      "POSTGRES_HOST=" + n.db,
      "POSTGRES_DB=postgres",
      "POSTGRES_PASSWORD=" + postgresPassword,
      "POSTGRES_USER_READ_WRITE=postgres",
      "PG_META_CRYPTO_KEY=" + pgMetaCryptoKey,
      "PGRST_DB_SCHEMAS=public,graphql_public",
      "PGRST_DB_MAX_ROWS=1000",
      "PGRST_DB_EXTRA_SEARCH_PATH=public",
      "DEFAULT_ORGANIZATION_NAME=" + input.studioOrganization,
      "DEFAULT_PROJECT_NAME=" + input.studioProject,
      "OPENAI_API_KEY=" + (input.openaiApiKey || ""),
      "SUPABASE_URL=http://" + name + ":8000",
      "SUPABASE_PUBLIC_URL=" + publicUrl,
      "SUPABASE_ANON_KEY=" + anonKey,
      "SUPABASE_SERVICE_KEY=" + serviceKey,
      "AUTH_JWT_SECRET=" + jwtSecret,
      "SUPABASE_PUBLISHABLE_KEY=",
      "SUPABASE_SECRET_KEY=",
      "ENABLED_FEATURES_LOGS_ALL=false",
      "SNIPPETS_MANAGEMENT_FOLDER=/app/snippets",
    ].join("\n"),
    mounts: [{ name: "snippets", mountPath: "/app/snippets", sizeGB: 1 }],
  });

  // Kong, the gateway: the only service with an address. The APIs are under
  // /auth/v1, /rest/v1, /realtime/v1, /storage/v1 and /functions/v1; everything
  // else is Studio, behind the dashboard sign-in.
  const kongYml = [
    ["http://auth:9999", "http://" + n.auth + ":9999"],
    ["http://rest:3000", "http://" + n.rest + ":3000"],
    ["http://realtime-dev.supabase-realtime:4000", "http://" + n.realtime + ":4000"],
    ["http://storage:5000", "http://" + n.storage + ":5000"],
    ["http://functions:9000", "http://" + n.functions + ":9000"],
    ["http://meta:8080", "http://" + n.meta + ":8080"],
    ["http://studio:3000", "http://" + n.studio + ":3000"],
  ].reduce((text, r) => text.split(r[0]).join(r[1]), KONG_YML);
  app({
    serviceName: name,
    image: input.kongImage,
    port: 8000,
    command: "exec sh /home/kong/kong-entrypoint.sh",
    env: [
      "KONG_DATABASE=off",
      "KONG_DECLARATIVE_CONFIG=/usr/local/kong/kong.yml",
      "KONG_ROUTER_FLAVOR=expressions",
      "KONG_DNS_ORDER=LAST,A,CNAME",
      "KONG_DNS_NOT_FOUND_TTL=1",
      "KONG_DNS_VALID_TTL=5",
      "KONG_PLUGINS=request-transformer,cors,key-auth,acl,basic-auth,request-termination,ip-restriction,post-function",
      "KONG_NGINX_PROXY_PROXY_BUFFER_SIZE=160k",
      "KONG_NGINX_PROXY_PROXY_BUFFERS=64 160k",
      "KONG_PROXY_ACCESS_LOG=/dev/stdout combined",
      // Requests arrive through the panel's HTTPS proxy.
      "KONG_PORT_MAPS=443:8000",
      "KONG_TRUSTED_IPS=0.0.0.0/0,::/0",
      "KONG_REAL_IP_HEADER=X-Forwarded-For",
      "KONG_REAL_IP_RECURSIVE=on",
      "SUPABASE_ANON_KEY=" + anonKey,
      "SUPABASE_SERVICE_KEY=" + serviceKey,
      "SUPABASE_PUBLISHABLE_KEY=",
      "SUPABASE_SECRET_KEY=",
      "ANON_KEY_ASYMMETRIC=",
      "SERVICE_ROLE_KEY_ASYMMETRIC=",
      "DASHBOARD_USERNAME=" + input.dashboardUser,
      "DASHBOARD_PASSWORD=" + input.dashboardPassword,
    ].join("\n"),
    files: [
      { path: "/home/kong/temp.yml", content: kongYml },
      { path: "/home/kong/kong-entrypoint.sh", content: KONG_ENTRYPOINT_SH },
    ],
  });

  return { services };
}

// ---- JSON Web Tokens: HS256 (HMAC with SHA-256), as generate-keys.sh signs them.

function signJwt(payload, secret) {
  const head = base64url(utf8(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const body = base64url(utf8(JSON.stringify(payload)));
  const signature = base64url(hmacSha256(utf8(secret), utf8(head + "." + body)));
  return head + "." + body + "." + signature;
}

function utf8(text) {
  const out = [];
  for (let i = 0; i < text.length; i++) {
    let c = text.charCodeAt(i);
    if (c >= 0xd800 && c < 0xdc00 && i + 1 < text.length) {
      c = 0x10000 + ((c - 0xd800) << 10) + (text.charCodeAt(++i) - 0xdc00);
    }
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return out;
}

function base64url(bytes) {
  const abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += abc[a >> 2] + abc[((a & 3) << 4) | (b >> 4)];
    if (i + 1 < bytes.length) out += abc[((b & 15) << 2) | (c >> 6)];
    if (i + 2 < bytes.length) out += abc[c & 63];
  }
  return out;
}

function hmacSha256(key, message) {
  if (key.length > 64) key = sha256(key);
  const inner = [];
  const outer = [];
  for (let i = 0; i < 64; i++) {
    const k = i < key.length ? key[i] : 0;
    inner.push(k ^ 0x36);
    outer.push(k ^ 0x5c);
  }
  return sha256(outer.concat(sha256(inner.concat(message))));
}

function sha256(bytes) {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const msg = bytes.slice();
  const bitLength = bytes.length * 8;
  msg.push(0x80);
  while (msg.length % 64 !== 56) msg.push(0);
  const high = Math.floor(bitLength / 0x100000000);
  msg.push((high >>> 24) & 255, (high >>> 16) & 255, (high >>> 8) & 255, high & 255);
  msg.push((bitLength >>> 24) & 255, (bitLength >>> 16) & 255, (bitLength >>> 8) & 255, bitLength & 255);
  const rotr = (x, r) => (x >>> r) | (x << (32 - r));
  const w = new Array(64);
  for (let off = 0; off < msg.length; off += 64) {
    for (let i = 0; i < 16; i++) {
      const j = off + i * 4;
      w[i] = ((msg[j] << 24) | (msg[j + 1] << 16) | (msg[j + 2] << 8) | msg[j + 3]) | 0;
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[i] + w[i]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0;
      d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  const out = [];
  for (let i = 0; i < 8; i++) out.push((H[i] >>> 24) & 255, (H[i] >>> 16) & 255, (H[i] >>> 8) & 255, H[i] & 255);
  return out;
}

// ---- Configuration files, from supabase/supabase docker/
// (in the edge functions, undefined is written as void 0).

// docker/volumes/api/kong.yml
const KONG_YML = `_format_version: '2.1'
_transform: true

###
### Consumers / Users
###
consumers:
  - username: DASHBOARD
  - username: anon
    keyauth_credentials:
      - key: $SUPABASE_ANON_KEY
      - key: $SUPABASE_PUBLISHABLE_KEY
  - username: service_role
    keyauth_credentials:
      - key: $SUPABASE_SERVICE_KEY
      - key: $SUPABASE_SECRET_KEY

###
### Access Control List
###
acls:
  - consumer: anon
    group: anon
  - consumer: service_role
    group: admin

###
### Dashboard credentials
###
basicauth_credentials:
  - consumer: DASHBOARD
    username: '$DASHBOARD_USERNAME'
    password: '$DASHBOARD_PASSWORD'

###
### API Routes
###
services:
  ## Open Auth routes
  - name: auth-v1-open
    _comment: 'Auth: /auth/v1/verify* -> http://auth:9999/verify*'
    url: http://auth:9999/verify
    routes:
      - name: auth-v1-open
        strip_path: true
        paths:
          - /auth/v1/verify
    plugins:
      - name: cors
  - name: auth-v1-open-callback
    _comment: 'Auth: /auth/v1/callback* -> http://auth:9999/callback*'
    url: http://auth:9999/callback
    routes:
      - name: auth-v1-open-callback
        strip_path: true
        paths:
          - /auth/v1/callback
    plugins:
      - name: cors
  - name: auth-v1-open-authorize
    _comment: 'Auth: /auth/v1/authorize* -> http://auth:9999/authorize*'
    url: http://auth:9999/authorize
    routes:
      - name: auth-v1-open-authorize
        strip_path: true
        paths:
          - /auth/v1/authorize
    plugins:
      - name: cors
  - name: auth-v1-open-jwks
    _comment: 'Auth: /auth/v1/.well-known/jwks.json -> http://auth:9999/.well-known/jwks.json'
    url: http://auth:9999/.well-known/jwks.json
    routes:
      - name: auth-v1-open-jwks
        strip_path: true
        paths:
          - /auth/v1/.well-known/jwks.json
    plugins:
      - name: cors
  - name: auth-v1-open-well-known-oauth
    _comment: 'Auth: /auth/v1/.well-known/oauth-authorization-server -> http://auth:9999/.well-known/oauth-authorization-server'
    url: http://auth:9999/.well-known/oauth-authorization-server
    routes:
      - name: auth-v1-open-well-known-oauth
        strip_path: true
        paths:
          - /auth/v1/.well-known/oauth-authorization-server
    plugins:
      - name: cors
  - name: auth-v1-open-well-known-openid
    _comment: 'Auth: /auth/v1/.well-known/openid-configuration -> http://auth:9999/.well-known/openid-configuration'
    url: http://auth:9999/.well-known/openid-configuration
    routes:
      - name: auth-v1-open-well-known-openid
        strip_path: true
        paths:
          - /auth/v1/.well-known/openid-configuration
    plugins:
      - name: cors

  - name: auth-v1-open-sso-acs
    url: "http://auth:9999/sso/saml/acs"
    routes:
      - name: auth-v1-open-sso-acs
        strip_path: true
        paths:
        - /auth/v1/sso/saml/acs
    plugins:
      - name: cors

  - name: auth-v1-open-sso-metadata
    url: "http://auth:9999/sso/saml/metadata"
    routes:
      - name: auth-v1-open-sso-metadata
        strip_path: true
        paths:
        - /auth/v1/sso/saml/metadata
    plugins:
      - name: cors

  ## OAuth 2.1 server endpoints that third-party clients call without an
  ## API key. The consent endpoints (/oauth/authorizations/...) stay on the
  ## secure auth-v1 route.
  - name: auth-v1-open-oauth
    _comment: 'Auth: /auth/v1/oauth/{authorize,clients/register,token,userinfo} -> http://auth:9999/oauth/*'
    url: http://auth:9999/
    routes:
      - name: auth-v1-open-oauth
        strip_path: false
        paths:
          - /auth/v1/oauth/(?<endpoint>authorize|clients/register|token|userinfo)$
    plugins:
      - name: cors
      - name: request-transformer
        config:
          replace:
            uri: /oauth/$(uri_captures.endpoint)

  ## Secure Auth routes
  - name: auth-v1
    _comment: 'Auth: /auth/v1/* -> http://auth:9999/*'
    url: http://auth:9999/
    routes:
      - name: auth-v1-all
        strip_path: true
        paths:
          - /auth/v1/
    plugins:
      - name: cors
      - name: key-auth
        config:
          hide_credentials: false
      - name: request-transformer
        config:
          add:
            headers:
              - "Authorization: $LUA_AUTH_EXPR"
          replace:
            headers:
              - "Authorization: $LUA_AUTH_EXPR"
      - name: acl
        config:
          hide_groups_header: true
          allow:
            - admin
            - anon

  ## OpenAPI root - admin only
  - name: rest-v1-openapi
    _comment: 'PostgREST OpenAPI root: /rest/v1/ -> <http://rest:3000/> (admin only). See <https://github.com/orgs/supabase/discussions/42949>'
    url: http://rest:3000/
    routes:
      - name: rest-v1-openapi-root
        strip_path: true
        expression: 'http.path == "/rest/v1/"'
    plugins:
      - name: cors
      - name: key-auth
        config:
          hide_credentials: false
      - name: request-transformer
        config:
          add:
            headers:
              - "Authorization: $LUA_AUTH_EXPR"
          replace:
            headers:
              - "Authorization: $LUA_AUTH_EXPR"
      - name: acl
        config:
          hide_groups_header: true
          allow:
            - admin

  ## Secure PostgREST routes
  - name: rest-v1
    _comment: 'PostgREST: /rest/v1/* -> http://rest:3000/*'
    url: http://rest:3000/
    routes:
      - name: rest-v1-all
        strip_path: true
        paths:
          - /rest/v1/
    plugins:
      - name: cors
      - name: key-auth
        config:
          hide_credentials: false
      - name: request-transformer
        config:
          add:
            headers:
              - "Authorization: $LUA_AUTH_EXPR"
          replace:
            headers:
              - "Authorization: $LUA_AUTH_EXPR"
      - name: acl
        config:
          hide_groups_header: true
          allow:
            - admin
            - anon
      # Sandboxes responses, since Studio shares this origin: a document opened
      # from these routes can't run script or submit forms. Subresources (<img>,
      # fetch, downloads) ignore the policy. media-src 'self' lets the browser's player
      # load audio and video opened directly, and style-src 'unsafe-inline' keeps
      # inline styles in SVG files. \`&sandbox_response\` is a YAML anchor:
      # the storage-v1 and functions-v1 services below reuse this same Lua code
      # through the \`*sandbox_response\` alias, which YAML expands into a copy.
      - name: post-function
        config:
          header_filter:
            - &sandbox_response |
              kong.response.set_header(
                "Content-Security-Policy",
                "default-src 'none'; media-src 'self'; style-src 'unsafe-inline'; sandbox"
              )

  ## Secure GraphQL routes
  - name: graphql-v1
    _comment: 'PostgREST: /graphql/v1/* -> http://rest:3000/rpc/graphql'
    url: http://rest:3000/rpc/graphql
    routes:
      - name: graphql-v1-all
        strip_path: true
        paths:
          - /graphql/v1
    plugins:
      - name: cors
      - name: key-auth
        config:
          hide_credentials: false
      - name: request-transformer
        config:
          add:
            headers:
              - "Content-Profile: graphql_public"
              - "Authorization: $LUA_AUTH_EXPR"
          replace:
            headers:
              - "Authorization: $LUA_AUTH_EXPR"
      - name: acl
        config:
          hide_groups_header: true
          allow:
            - admin
            - anon

  ## Secure Realtime routes
  - name: realtime-v1-ws
    _comment: 'Realtime: /realtime/v1/* -> ws://realtime:4000/socket/*'
    url: http://realtime-dev.supabase-realtime:4000/socket
    protocol: ws
    routes:
      - name: realtime-v1-ws
        strip_path: true
        paths:
          - /realtime/v1/
    plugins:
      - name: cors
      - name: key-auth
        config:
          hide_credentials: false
      - name: request-transformer
        config:
          add:
            headers:
              - "x-api-key:$LUA_RT_WS_EXPR"
          replace:
            querystring:
              - "apikey:$LUA_RT_WS_EXPR"
      - name: acl
        config:
          hide_groups_header: true
          allow:
            - admin
            - anon

  # Block access to /realtime/v1/api/openapi
  - name: realtime-v1-rest-openapi
    _comment: 'Realtime: /realtime/v1/api/openapi/* -> http://realtime:4000/api/openapi/* (blocked)'
    url: http://realtime-dev.supabase-realtime:4000/api/openapi
    protocol: http
    routes:
      - name: realtime-v1-rest-openapi
        strip_path: true
        paths:
          - /realtime/v1/api/openapi
    plugins:
      - name: request-termination
        config:
          status_code: 403
          message: "Access is forbidden."

  # Block access to /realtime/v1/api/tenants
  - name: realtime-v1-rest-tenants
    _comment: 'Realtime: /realtime/v1/api/tenants/* -> http://realtime:4000/api/tenants/* (blocked)'
    url: http://realtime-dev.supabase-realtime:4000/api/tenants
    protocol: http
    routes:
      - name: realtime-v1-rest-tenants
        strip_path: true
        paths:
          - /realtime/v1/api/tenants
    plugins:
      - name: request-termination
        config:
          status_code: 403
          message: "Access is forbidden."

  - name: realtime-v1-rest
    _comment: 'Realtime: /realtime/v1/api/* -> http://realtime:4000/api/*'
    url: http://realtime-dev.supabase-realtime:4000/api
    protocol: http
    routes:
      - name: realtime-v1-rest
        strip_path: true
        paths:
          - /realtime/v1/api
    plugins:
      - name: cors
      - name: key-auth
        config:
          hide_credentials: false
      - name: request-transformer
        config:
          add:
            headers:
              - "Authorization: $LUA_AUTH_EXPR"
          replace:
            headers:
              - "Authorization: $LUA_AUTH_EXPR"
      - name: acl
        config:
          hide_groups_header: true
          allow:
            - admin
            - anon

  ## Storage API endpoint (with Authorization header transformation).
  ## No key-auth - S3 protocol requests don't carry an apikey header.
  ##
  ## The request-transformer translates opaque API keys to asymmetric JWTs
  ## and passes through existing Authorization headers (user JWTs, AWS SigV4).
  ## When no Authorization or apikey header is present (S3 presigned URLs),
  ## the Lua expression evaluates to nil which Kong renders as empty string.
  ## The post-function strips this empty header so Storage's S3 signature
  ## verification falls through to query-parameter parsing.
  - name: storage-v1
    _comment: 'Storage: /storage/v1/* -> http://storage:5000/*'
    url: http://storage:5000/
    routes:
      - name: storage-v1-all
        strip_path: true
        paths:
          - /storage/v1/
    plugins:
      - name: cors
      - name: request-transformer
        config:
          add:
            headers:
              - "Authorization: $LUA_AUTH_EXPR"
          replace:
            headers:
              - "Authorization: $LUA_AUTH_EXPR"
      - name: post-function
        config:
          access:
            - |
              local auth = kong.request.get_header("authorization")
              if auth == nil or auth == "" or auth:find("^%s*$") then
                kong.service.request.clear_header("authorization")
              end
          header_filter:
            # Same Lua code as the rest-v1 service (YAML alias of \`&sandbox_response\`)
            - *sandbox_response

  ## Edge Functions routes
  ##
  ## Functions header handling: opaque sb_ keys are translated to the pre-signed
  ## internal asymmetric JWT and injected as a raw \`sb-api-key\` header (no
  ## \`Bearer\` prefix), while \`Authorization\` is left untouched so user-session
  ## JWTs and legacy bearers flow through to the runtime.
  ##
  ## No \`key-auth\`: Functions is a passthrough that does NOT validate keys. Kong
  ## cannot reject an invalid key while still letting unauthenticated requests
  ## through (key-auth's \`anonymous\` fallback accepts missing AND invalid keys
  ## alike), so unknown/invalid keys simply pass to the runtime, which handles
  ## verify_jwt itself.
  ##
  ## The request-transformer strips any client-supplied \`sb-api-key\` (anti-spoof)
  ## and re-adds the translated value; on no match the Lua expression yields nil
  ## (an empty header) which the post-function then removes.
  ##
  ## No \`cors\`: functions handle CORS themselves, as on the platform. Preflights
  ## reach the function and its responses pass through unchanged.
  - name: functions-v1
    _comment: 'Edge Functions: /functions/v1/* -> http://functions:9000/*'
    url: http://functions:9000/
    # Limit inactivity between reads, leaving 10s for the runtime's 150s idle timeout.
    read_timeout: 160000
    routes:
      - name: functions-v1-metrics-blocked
        expression: 'http.path == "/functions/v1/_internal/metrics"'
        priority: 100
        plugins:
          - name: post-function
            config:
              access:
                - |
                  return kong.response.exit(404, '{"code":"NOT_FOUND","message":"Requested function was not found"}', {
                    ["Content-Type"] = "application/json",
                    ["sb-error-code"] = "NOT_FOUND",
                    ["Access-Control-Allow-Origin"] = "*",
                    ["Access-Control-Allow-Headers"] = "authorization, x-client-info, apikey",
                    ["Access-Control-Expose-Headers"] = "sb-error-code",
                  })
              header_filter:
                - *sandbox_response
      - name: functions-v1-all
        strip_path: true
        paths:
          - /functions/v1/
    plugins:
      - name: request-transformer
        config:
          remove:
            headers:
              - "sb-api-key"
          add:
            headers:
              - "sb-api-key:$LUA_FUNCTIONS_EXPR"
      - name: post-function
        config:
          access:
            - |
              local v = kong.request.get_header("sb-api-key")
              if v == nil or v == "" or v:find("^%s*$") then
                kong.service.request.clear_header("sb-api-key")
              end
          header_filter:
            # Same Lua code as the rest-v1 service (YAML alias of \`&sandbox_response\`)
            - *sandbox_response

  ## OAuth 2.0 Authorization Server Metadata (RFC 8414)
  - name: well-known-oauth
    _comment: 'Auth: /.well-known/oauth-authorization-server/auth/v1 -> http://auth:9999/.well-known/oauth-authorization-server'
    url: http://auth:9999/.well-known/oauth-authorization-server
    routes:
      - name: well-known-oauth
        strip_path: true
        paths:
          - /.well-known/oauth-authorization-server/auth/v1
    plugins:
      - name: cors

  ## Analytics routes
  ## Not used - Studio and Vector talk directly to analytics via Docker networking.
  ## If external access is needed, add routes with key-auth matching Logflare's x-api-key auth.
  # - name: analytics-v1-api
  #   _comment: 'Analytics: /analytics/v1/api/endpoints/* -> http://logflare:4000/api/endpoints/*'
  #   url: http://analytics:4000/api/endpoints
  #   routes:
  #     - name: analytics-v1-api
  #       strip_path: true
  #       paths:
  #         - /analytics/v1/api/endpoints/
  # - name: analytics-v1
  #   _comment: 'Analytics: /analytics/v1/* -> http://logflare:4000/*'
  #   url: http://analytics:4000/
  #   routes:
  #     - name: dashboard-v1-all
  #       strip_path: true
  #       paths:
  #         - /analytics/v1
  #   plugins:
  #     - name: cors
  #     - name: basic-auth
  #       config:
  #         hide_credentials: true

  ## Secure Database routes
  - name: meta
    _comment: 'pg-meta: /pg/* -> http://pg-meta:8080/*'
    url: http://meta:8080/
    routes:
      - name: meta-all
        strip_path: true
        paths:
          - /pg/
    plugins:
      - name: key-auth
        config:
          hide_credentials: false
      - name: acl
        config:
          hide_groups_header: true
          allow:
            - admin

  ## Block access to /api/mcp
  - name: mcp-blocker
    _comment: 'Block direct access to /api/mcp'
    url: http://studio:3000/api/mcp
    routes:
      - name: mcp-blocker-route
        strip_path: true
        paths:
          - /api/mcp
    plugins:
      - name: request-termination
        config:
          status_code: 403
          message: "Access is forbidden."

  ## MCP endpoint - local access
  - name: mcp
    _comment: 'MCP: /mcp -> http://studio:3000/api/mcp (local access)'
    url: http://studio:3000/api/mcp
    routes:
      - name: mcp
        strip_path: true
        paths:
          - /mcp
    plugins:
      # Block access to /mcp by default
      - name: request-termination
        config:
          status_code: 403
          message: "Access is forbidden."
      # Enable local access (danger zone!)
      # 1. Comment out the 'request-termination' section above
      # 2. Uncomment the entire section below, including 'deny'
      # 3. Add your local IPs to the 'allow' list
      #- name: ip-restriction
      #  config:
      #    allow:
      #      - 127.0.0.1
      #      - ::1
      #    deny: []

  ## Protected Dashboard - catch all remaining routes
  ## No cors plugin: only Studio's own pages call these routes, from the same origin.
  - name: dashboard
    _comment: 'Studio: /* -> http://studio:3000/*'
    url: http://studio:3000/
    routes:
      - name: dashboard-all
        strip_path: true
        paths:
          - /
    plugins:
      - name: basic-auth
        config:
          hide_credentials: true
`;

// docker/volumes/api/kong-entrypoint.sh
const KONG_ENTRYPOINT_SH = `#!/bin/sh
# Custom entrypoint for Kong that builds Lua expressions for request-transformer
# and performs environment variable substitution in the declarative config.

# Build Lua expressions for translating opaque API keys to asymmetric JWTs.
# When opaque keys are not configured (empty env vars), expressions fall through
# to legacy-only behavior - just passing apikey as-is.
#
# Full expression logic (when opaque keys are configured):
#   1. If Authorization header exists and is NOT an sb_ key -> pass through (user session JWT)
#   2. If apikey matches secret key -> set service_role asymmetric JWT internal "API key"
#   3. If apikey matches publishable key -> set anon asymmetric JWT internal "API key"
#   4. Fallback: pass apikey as-is (legacy HS256 JWT)

if [ -n "$SUPABASE_SECRET_KEY" ] && [ -n "$SUPABASE_PUBLISHABLE_KEY" ]; then
    # Opaque keys configured -> full translation expressions
    \x65xport LUA_AUTH_EXPR="\\$((headers.authorization ~= nil and headers.authorization:sub(1, 10) ~= 'Bearer sb_' and headers.authorization) or (headers.apikey == '$SUPABASE_SECRET_KEY' and 'Bearer $SERVICE_ROLE_KEY_ASYMMETRIC') or (headers.apikey == '$SUPABASE_PUBLISHABLE_KEY' and 'Bearer $ANON_KEY_ASYMMETRIC') or headers.apikey)"

    # Realtime WebSocket: reads from query_params.apikey (supabase-js sends apikey
    # via query string), outputs to x-api-key header which Realtime checks first.
    \x65xport LUA_RT_WS_EXPR="\\$((query_params.apikey == '$SUPABASE_SECRET_KEY' and '$SERVICE_ROLE_KEY_ASYMMETRIC') or (query_params.apikey == '$SUPABASE_PUBLISHABLE_KEY' and '$ANON_KEY_ASYMMETRIC') or query_params.apikey)"

    # Functions: translate opaque sb_ keys to the pre-signed internal asymmetric
    # JWT and emit it as a raw \`sb-api-key\` header (no Bearer prefix), leaving
    # Authorization untouched. The key is read from the apikey header or an
    # Authorization \`Bearer sb_...\` fallback (header only, matching platform
    # behavior. On no match the expression yields nil (rendered as an empty
    # header) which the route's post-function then strips.
    \x65xport LUA_FUNCTIONS_EXPR="\\$((headers.apikey == '$SUPABASE_SECRET_KEY' and '$SERVICE_ROLE_KEY_ASYMMETRIC') or (headers.apikey == '$SUPABASE_PUBLISHABLE_KEY' and '$ANON_KEY_ASYMMETRIC') or (headers.authorization == 'Bearer $SUPABASE_SECRET_KEY' and '$SERVICE_ROLE_KEY_ASYMMETRIC') or (headers.authorization == 'Bearer $SUPABASE_PUBLISHABLE_KEY' and '$ANON_KEY_ASYMMETRIC') or nil)"
else
    # Legacy API keys, not sb_ API keys -> pass apikey through unchanged
    \x65xport LUA_AUTH_EXPR="\\$((headers.authorization ~= nil and headers.authorization:sub(1, 10) ~= 'Bearer sb_' and headers.authorization) or headers.apikey)"
    \x65xport LUA_RT_WS_EXPR="\\$(query_params.apikey)"

    # Functions: no opaque keys configured -> never set sb-api-key (the empty
    # value is stripped by the route's post-function).
    \x65xport LUA_FUNCTIONS_EXPR="\\$(nil)"
fi

# Substitute environment variables in the Kong declarative config.
# Uses awk instead of eval/echo to preserve YAML quoting (eval strips double
# quotes, breaking "Header: value" patterns that YAML parses as mappings).
awk '{
  result = ""
  rest = $0
  while (match(rest, /\\$[A-Za-z_][A-Za-z_0-9]*/)) {
    varname = substr(rest, RSTART + 1, RLENGTH - 1)
    if (varname in ENVIRON) {
      result = result substr(rest, 1, RSTART - 1) ENVIRON[varname]
    } else {
      result = result substr(rest, 1, RSTART + RLENGTH - 1)
    }
    rest = substr(rest, RSTART + RLENGTH)
  }
  print result rest
}' /home/kong/temp.yml > "$KONG_DECLARATIVE_CONFIG"

# Remove empty key-auth credentials (unconfigured opaque keys)
sed -i '/^[[:space:]]*- key:[[:space:]]*$/d' "$KONG_DECLARATIVE_CONFIG"

exec /entrypoint.sh kong docker-start
`;

// docker/volumes/db/realtime.sql
const DB_REALTIME_SQL = `\\set pguser \`echo "$POSTGRES_USER"\`

create schema if not exists _realtime;
alter schema _realtime owner to :pguser;
`;

// docker/volumes/db/webhooks.sql
const DB_WEBHOOKS_SQL = `BEGIN;
  -- Create pg_net extension
  CREATE EXTENSION IF NOT EXISTS pg_net SCHEMA extensions;
  -- Create supabase_functions schema
  CREATE SCHEMA supabase_functions AUTHORIZATION supabase_admin;
  GRANT USAGE ON SCHEMA supabase_functions TO postgres, anon, authenticated, service_role;
  ALTER DEFAULT PRIVILEGES IN SCHEMA supabase_functions GRANT ALL ON TABLES TO postgres, anon, authenticated, service_role;
  ALTER DEFAULT PRIVILEGES IN SCHEMA supabase_functions GRANT ALL ON FUNCTIONS TO postgres, anon, authenticated, service_role;
  ALTER DEFAULT PRIVILEGES IN SCHEMA supabase_functions GRANT ALL ON SEQUENCES TO postgres, anon, authenticated, service_role;
  -- supabase_functions.migrations definition
  CREATE TABLE supabase_functions.migrations (
    version text PRIMARY KEY,
    inserted_at timestamptz NOT NULL DEFAULT NOW()
  );
  -- Initial supabase_functions migration
  INSERT INTO supabase_functions.migrations (version) VALUES ('initial');
  -- supabase_functions.hooks definition
  CREATE TABLE supabase_functions.hooks (
    id bigserial PRIMARY KEY,
    hook_table_id integer NOT NULL,
    hook_name text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT NOW(),
    request_id bigint
  );
  CREATE INDEX supabase_functions_hooks_request_id_idx ON supabase_functions.hooks USING btree (request_id);
  CREATE INDEX supabase_functions_hooks_h_table_id_h_name_idx ON supabase_functions.hooks USING btree (hook_table_id, hook_name);
  COMMENT ON TABLE supabase_functions.hooks IS 'Supabase Functions Hooks: Audit trail for triggered hooks.';
  CREATE FUNCTION supabase_functions.http_request()
    RETURNS trigger
    LANGUAGE plpgsql
    AS $function$
    DECLARE
      request_id bigint;
      payload jsonb;
      url text := TG_ARGV[0]::text;
      method text := TG_ARGV[1]::text;
      headers jsonb DEFAULT '{}'::jsonb;
      params jsonb DEFAULT '{}'::jsonb;
      timeout_ms integer DEFAULT 1000;
    BEGIN
      IF url IS NULL OR url = 'null' THEN
        RAISE EXCEPTION 'url argument is missing';
      END IF;

      IF method IS NULL OR method = 'null' THEN
        RAISE EXCEPTION 'method argument is missing';
      END IF;

      IF TG_ARGV[2] IS NULL OR TG_ARGV[2] = 'null' THEN
        headers = '{"Content-Type": "application/json"}'::jsonb;
      ELSE
        headers = TG_ARGV[2]::jsonb;
      END IF;

      IF TG_ARGV[3] IS NULL OR TG_ARGV[3] = 'null' THEN
        params = '{}'::jsonb;
      ELSE
        params = TG_ARGV[3]::jsonb;
      END IF;

      IF TG_ARGV[4] IS NULL OR TG_ARGV[4] = 'null' THEN
        timeout_ms = 1000;
      ELSE
        timeout_ms = TG_ARGV[4]::integer;
      END IF;

      CASE
        WHEN method = 'GET' THEN
          SELECT http_get INTO request_id FROM net.http_get(
            url,
            params,
            headers,
            timeout_ms
          );
        WHEN method = 'POST' THEN
          payload = jsonb_build_object(
            'old_record', OLD,
            'record', NEW,
            'type', TG_OP,
            'table', TG_TABLE_NAME,
            'schema', TG_TABLE_SCHEMA
          );

          SELECT http_post INTO request_id FROM net.http_post(
            url,
            payload,
            params,
            headers,
            timeout_ms
          );
        ELSE
          RAISE EXCEPTION 'method argument % is invalid', method;
      END CASE;

      INSERT INTO supabase_functions.hooks
        (hook_table_id, hook_name, request_id)
      VALUES
        (TG_RELID, TG_NAME, request_id);

      RETURN NEW;
    END
  $function$;
  -- Supabase super admin
  DO
  $$
  BEGIN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_roles
      WHERE rolname = 'supabase_functions_admin'
    )
    THEN
      CREATE USER supabase_functions_admin NOINHERIT CREATEROLE LOGIN NOREPLICATION;
    END IF;
  END
  $$;
  GRANT ALL PRIVILEGES ON SCHEMA supabase_functions TO supabase_functions_admin;
  GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA supabase_functions TO supabase_functions_admin;
  GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA supabase_functions TO supabase_functions_admin;
  ALTER USER supabase_functions_admin SET search_path = "supabase_functions";
  ALTER table "supabase_functions".migrations OWNER TO supabase_functions_admin;
  ALTER table "supabase_functions".hooks OWNER TO supabase_functions_admin;
  ALTER function "supabase_functions".http_request() OWNER TO supabase_functions_admin;
  GRANT supabase_functions_admin TO postgres;
  -- http_request() is SECURITY DEFINER and runs as supabase_functions_admin. Serializing
  -- NEW/OLD can touch objects in the extensions schema (PostGIS geometry reads
  -- extensions.spatial_ref_sys), so the role needs USAGE on it.
  GRANT USAGE ON SCHEMA extensions TO supabase_functions_admin;
  -- Remove unused supabase_pg_net_admin role
  DO
  $$
  BEGIN
    IF EXISTS (
      SELECT 1
      FROM pg_roles
      WHERE rolname = 'supabase_pg_net_admin'
    )
    THEN
      REASSIGN OWNED BY supabase_pg_net_admin TO supabase_admin;
      DROP OWNED BY supabase_pg_net_admin;
      DROP ROLE supabase_pg_net_admin;
    END IF;
  END
  $$;
  INSERT INTO supabase_functions.migrations (version) VALUES ('20210809183423_update_grants');
  ALTER function supabase_functions.http_request() SECURITY DEFINER;
  ALTER function supabase_functions.http_request() SET search_path = supabase_functions;
  REVOKE ALL ON FUNCTION supabase_functions.http_request() FROM PUBLIC;
  GRANT EXECUTE ON FUNCTION supabase_functions.http_request() TO postgres, anon, authenticated, service_role;
COMMIT;
`;

// docker/volumes/db/roles.sql
const DB_ROLES_SQL = `-- NOTE: change to your own passwords for production environments
\\set pgpass \`echo "$POSTGRES_PASSWORD"\`

ALTER USER authenticator WITH PASSWORD :'pgpass';
ALTER USER pgbouncer WITH PASSWORD :'pgpass';
ALTER USER supabase_auth_admin WITH PASSWORD :'pgpass';
ALTER USER supabase_functions_admin WITH PASSWORD :'pgpass';
ALTER USER supabase_storage_admin WITH PASSWORD :'pgpass';
`;

// docker/volumes/db/jwt.sql
const DB_JWT_SQL = `\\set jwt_exp \`echo "$JWT_EXP"\`

ALTER DATABASE postgres SET "app.settings.jwt_exp" TO :'jwt_exp';
`;

// docker/volumes/db/_supabase.sql
const DB_SUPABASE_SQL = `\\set pguser \`echo "$POSTGRES_USER"\`

CREATE DATABASE _supabase WITH OWNER :pguser;
`;

// docker/volumes/db/logs.sql
const DB_LOGS_SQL = `\\set pguser \`echo "$POSTGRES_USER"\`

\\c _supabase
create schema if not exists _analytics;
alter schema _analytics owner to :pguser;
\\c postgres
`;

// docker/volumes/db/pooler.sql
const DB_POOLER_SQL = `\\set pguser \`echo "$POSTGRES_USER"\`

\\c _supabase
create schema if not exists _supavisor;
alter schema _supavisor owner to :pguser;
\\c postgres
`;

// docker/volumes/db/privileges.sql
const DB_PRIVILEGES_SQL = `-- Keep new tables and sequences in the public schema closed to the API roles
-- until access is granted explicitly. New functions stay executable through
-- the built-in grant to PUBLIC.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE SELECT, INSERT, UPDATE, DELETE ON TABLES FROM anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE USAGE, SELECT, UPDATE ON SEQUENCES FROM anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated, service_role;
`;

// docker/volumes/pooler/pooler.exs
const POOLER_EXS = `{:ok, _} = Application.ensure_all_started(:supavisor)

{:ok, version} =
  case Supavisor.Repo.query!("select version()") do
    %{rows: [[ver]]} -> Supavisor.Helpers.parse_pg_version(ver)
    _ -> nil
  end

params = %{
  "external_id" => System.get_env("POOLER_TENANT_ID"),
  "db_host" => System.get_env("POSTGRES_HOST") || "db",
  "db_port" => System.get_env("POSTGRES_PORT"),
  "db_database" => System.get_env("POSTGRES_DB"),
  "require_user" => false,
  "auth_query" => "SELECT * FROM pgbouncer.get_auth($1)",
  "default_max_clients" => System.get_env("POOLER_MAX_CLIENT_CONN"),
  "default_pool_size" => System.get_env("POOLER_DEFAULT_POOL_SIZE"),
  "default_parameter_status" => %{"server_version" => version},
  "users" => [%{
    "db_user" => "pgbouncer",
    "db_password" => System.get_env("POSTGRES_PASSWORD"),
    "mode_type" => System.get_env("POOLER_POOL_MODE"),
    "pool_size" => System.get_env("POOLER_DEFAULT_POOL_SIZE"),
    "is_manager" => true
  }]
}

if !Supavisor.Tenants.get_tenant_by_external_id(params["external_id"]) do
  {:ok, _} = Supavisor.Tenants.create_tenant(params)
end
`;

// docker/volumes/functions/main/index.ts
const FN_MAIN_INDEX_TS = `import * as jose from 'jsr:@panva/jose@6'
import { emitLog, logInternal } from './logging.ts'
import { startMemoryPressureLoop } from './memory-pressure.ts'
import { handleMetricsRequest } from './metrics.ts'

logInternal('main', 'info', 'main function started')
startMemoryPressureLoop()

addEventListener('unhandledrejection', (ev) => {
  // Without preventDefault(), a floating rejection destroys the main worker and the process exits.
  // Sync throws inside timer callbacks are still fatal; wrap them in try/catch.
  ev.preventDefault()
  logInternal('main', 'error', 'unhandled promise rejection in main worker', ev.reason)
})

const MAX_WORKER_RETRIES = 3

const JWT_SECRET = Deno.env.get('JWT_SECRET')
const SUPABASE_JWKS = parseJwks(Deno.env.get('SUPABASE_JWKS'))
const LOCAL_JWKS = SUPABASE_JWKS ? jose.createLocalJWKSet(SUPABASE_JWKS) : null
const VERIFY_JWT = Deno.env.get('VERIFY_JWT') === 'true'

type AuthFailure = {
  code: RequestErrors
  message?: string
}

type FunctionFailure = {
  code: RequestErrors
  message: string
  status: number
}

\x65xport enum RequestErrors {
  InvalidLegacyJWT = 'UNAUTHORIZED_LEGACY_JWT',
  InvalidAsymmetricJWT = 'UNAUTHORIZED_ASYMMETRIC_JWT',
  InvalidTokenFormat = 'UNAUTHORIZED_INVALID_JWT_FORMAT',
  UnsupportedTokenAlgorithm = 'UNAUTHORIZED_UNSUPPORTED_TOKEN_ALGORITHM',
  MissingAuthHeader = 'UNAUTHORIZED_NO_AUTH_HEADER',
  NotFound = 'NOT_FOUND',
  BootError = 'BOOT_ERROR',
  EdgeFunctionError = 'EDGE_FUNCTION_ERROR',
  IdleTimeout = 'IDLE_TIMEOUT',
  WorkerResourceLimit = 'WORKER_RESOURCE_LIMIT',
  WorkerUnavailable = 'WORKER_UNAVAILABLE',
  WorkerReclaimed = 'WORKER_RECLAIMED',
  WorkerRequestCancelled = 'WORKER_REQUEST_CANCELLED',
  WorkerError = 'WORKER_ERROR',
  InvalidResponseStatusCode = 'INVALID_RESPONSE_STATUS_CODE',
}

// Errors from this router stay readable from browsers, as on the platform.
// Function responses keep the function's own CORS headers.
const ERROR_CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey',
  'Access-Control-Expose-Headers': 'sb-error-code',
}

function getFunctionErrorResponse({ code, message, status }: FunctionFailure): Response {
  return Response.json(
    { code, message },
    {
      status,
      headers: {
        ...ERROR_CORS_HEADERS,
        'sb-error-code': code,
      },
    }
  )
}

function onError(e: unknown): Response {
  const ref = crypto.randomUUID()
  logInternal('main', 'error', \`unhandled error in request handler (ref: \${ref})\`, e)
  return getFunctionErrorResponse({
    code: RequestErrors.BootError,
    message: \`Internal Server Error (ref: \${ref})\`,
    status: 503,
  })
}

function handleWorkerResponse(response: Response): Response {
  if (response.status < 500) return response

  const headers = new Headers(response.headers)
  headers.set('sb-error-code', RequestErrors.EdgeFunctionError)

  const exposedHeaders = (headers.get('Access-Control-Expose-Headers') ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean)
  if (!exposedHeaders.some((name) => name.toLowerCase() === 'sb-error-code')) {
    exposedHeaders.push('sb-error-code')
  }
  headers.set('Access-Control-Expose-Headers', exposedHeaders.join(', '))

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

function resolveRuntimeError(e: unknown): FunctionFailure {
  // These error classes are supplied by Edge Runtime, rather than stock Deno.
  if (e instanceof Deno.errors.InvalidWorkerCreation) {
    return {
      code: RequestErrors.BootError,
      message: 'Function failed to start (please check logs)',
      status: 503,
    }
  }
  // Before v1.80.0, resource exhaustion also surfaced as WorkerRequestCancelled.
  const ResourceLimitError =
    Deno.errors.WorkerResourceExhausted ?? Deno.errors.WorkerRequestCancelled
  if (e instanceof ResourceLimitError) {
    return {
      code: RequestErrors.WorkerResourceLimit,
      message: 'Function failed due to not having enough compute resources (please check logs)',
      status: 546,
    }
  }
  if (Deno.errors.WorkerUnavailable && e instanceof Deno.errors.WorkerUnavailable) {
    return {
      code: RequestErrors.WorkerUnavailable,
      message: 'No worker was available to start the function. Try again later.',
      status: 503,
    }
  }
  if (Deno.errors.WorkerReclaimed && e instanceof Deno.errors.WorkerReclaimed) {
    return {
      code: RequestErrors.WorkerReclaimed,
      message: 'The runtime stopped the worker while it was handling the request.',
      status: 503,
    }
  }
  if (e instanceof Deno.errors.WorkerRequestCancelled) {
    return {
      code: RequestErrors.WorkerRequestCancelled,
      message: 'The runtime cancelled the request without reporting a cause.',
      status: 503,
    }
  }
  if (e instanceof Deno.errors.WorkerRequestIdleTimeout) {
    return {
      code: RequestErrors.IdleTimeout,
      message: 'Request idle timeout limit (150s) reached',
      status: 504,
    }
  }
  // No dedicated runtime error class exists for invalid response statuses.
  // The Response constructor throws directly here or inside the user worker.
  if (
    (e instanceof RangeError || e instanceof Deno.errors.InvalidWorkerResponse) &&
    e.message.includes('is not equal to 101 and outside the range [200, 599]')
  ) {
    return {
      code: RequestErrors.InvalidResponseStatusCode,
      message: 'Function returned an invalid HTTP status code (please check logs)',
      status: 500,
    }
  }
  if (
    e instanceof Deno.errors.WorkerAlreadyRetired ||
    e instanceof Deno.errors.InvalidWorkerResponse
  ) {
    return {
      code: RequestErrors.WorkerError,
      message: 'Function exited due to an error (please check logs)',
      status: 500,
    }
  }
  return { code: RequestErrors.EdgeFunctionError, message: 'Internal Server Error', status: 500 }
}

// NOTE:(kallebysantos) We don't check for valid keys but just the bare array parsing,
// let this for 'jose' lib verification
\x65xport function parseJwks(raw: string | void): jose.JSONWebKeySet | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    if (parsed?.keys && Array.isArray(parsed.keys)) {
      return parsed as jose.JSONWebKeySet
    }
    return null
  } catch {
    return null
  }
}

/**
 * Extract JWT token from 'Authorization' header or fallback to 'sb-api-key' compatibility
 *
 * Parses the Authorization header to extract the Bearer token.
 * Expects format: "Bearer <token>"
 *
 * @param req - The HTTP request object
 * @returns The JWT token string or an authentication failure
 */
function extractBearerToken(authHeader: string | null): string | null {
  const tokenParts = (authHeader ?? '').trim().split(/\\s+/)
  const [bearer, token] = tokenParts
  if (bearer.toLowerCase() !== 'bearer' || tokenParts.length !== 2 || !token) {
    return null
  }
  return token
}

function getAuthToken(req: Request): string | AuthFailure {
  const authHeader = req.headers.get('authorization')
  const sbApiKeyCompatibilityToken = req.headers.get('sb-api-key')

  if (!authHeader && !sbApiKeyCompatibilityToken) {
    return {
      code: RequestErrors.MissingAuthHeader,
      message: 'Missing authorization header',
    }
  }

  // NOTE:(kallebysantos) Compatibility mode is triggered when all conditions match:
  // - API proxy mints a temp token
  // - Original bearer is not present or is ApiKey
  const bearerToken = extractBearerToken(authHeader)
  const token = !bearerToken || bearerToken.startsWith('sb_')
    ? sbApiKeyCompatibilityToken
    : bearerToken

  if (!token) {
    return {
      code: RequestErrors.InvalidTokenFormat,
      message: 'Invalid JWT format',
    }
  }

  return token
}

function getAuthErrorResponse({ code, message = 'Invalid JWT' }: AuthFailure) {
  return Response.json(
    {
      code,
      message,
      // DEPRECATED: Retained for backward compatibility.
      msg: message,
    },
    {
      status: 401,
      headers: {
        ...ERROR_CORS_HEADERS,
        'sb-error-code': code,
      },
    }
  )
}

async function isValidLegacyJWT(jwt: string): Promise<AuthFailure | null> {
  if (!JWT_SECRET) {
    logInternal('main', 'error', 'JWT_SECRET not available for HS256 token verification')
    return { code: RequestErrors.InvalidLegacyJWT }
  }

  const encoder = new TextEncoder();
  const secretKey = encoder.encode(JWT_SECRET);

  try {
    await jose.jwtVerify(jwt, secretKey);
  } catch (e) {
    logInternal('main', 'error', 'Symmetric Legacy JWT verification error', e);
    return { code: RequestErrors.InvalidLegacyJWT }
  }
  return null
}

async function isValidJWT(jwt: string): Promise<AuthFailure | null> {
  if (!LOCAL_JWKS) {
    logInternal('main', 'error', 'JWKS not available for ES256/RS256 token verification')
    return { code: RequestErrors.InvalidAsymmetricJWT }
  }

  try {
    await jose.jwtVerify(jwt, LOCAL_JWKS);
  } catch (e) {
    logInternal('main', 'error', 'Asymmetric JWT verification error', e);
    return { code: RequestErrors.InvalidAsymmetricJWT }
  }

  return null
}

/**
 * Verify JWT token, handling both legacy (HS256) and newer (ES256/RS256) algorithms
 * 
 * This function automatically detects the algorithm used in the token and applies
 * the appropriate verification method:
 * - HS256: Uses JWT_SECRET (symmetric key)
 * - ES256/RS256: Uses JWKS endpoint (asymmetric public keys)
 * 
 * This fix ensures compatibility with both legacy tokens and newer asymmetric tokens,
 * resolving the "Key for the ES256 algorithm must be of type CryptoKey" error.
 * 
 * @param jwt - The JWT token string to verify
 * @returns Authentication failure details, or null when verification succeeds
 */
async function isValidHybridJWT(jwt: string): Promise<AuthFailure | null> {
  let jwtAlgorithm: string | void
  try {
    jwtAlgorithm = jose.decodeProtectedHeader(jwt).alg
  } catch (e) {
    logInternal('main', 'error', 'JWT format error', e)
    return {
      code: RequestErrors.InvalidTokenFormat,
      message: 'Invalid JWT format',
    }
  }

  if (typeof jwtAlgorithm !== 'string' || !jwtAlgorithm) {
    return {
      code: RequestErrors.InvalidTokenFormat,
      message: 'Invalid JWT format',
    }
  }

  if (jwtAlgorithm === 'HS256') {
    logInternal('main', 'info', \`Legacy token type detected, attempting \${jwtAlgorithm} verification.\`)

    return await isValidLegacyJWT(jwt)
  }

  if (jwtAlgorithm === 'ES256' || jwtAlgorithm === 'RS256') {
    return await isValidJWT(jwt)
  }

  return {
    code: RequestErrors.UnsupportedTokenAlgorithm,
    message: \`Unsupported JWT algorithm \${jwtAlgorithm}\`,
  }
}

Deno.serve({ onError }, async (req: Request) => {
  const start = performance.now()
  const requestId = crypto.randomUUID()
  const url = new URL(req.url)
  const { pathname } = url
  if (pathname === '/_internal/metrics') {
    return handleMetricsRequest(req)
  }

  const path_parts = pathname.split('/')
  const service_name = path_parts[1]

  // Every response this handler returns goes through logResponse, so each request
  // gets exactly one record. Thrown errors are answered by onError instead.
  const logResponse = (response: Response, executionId?: string): Response => {
    try {
      emitLog({
        stream: 'request',
        timestamp: new Date().toISOString(),
        msg: \`\${req.method} \${pathname} \${response.status}\`,
        metadata: {
          // Omitted for the bare root path; Vector then stores null.
          function_id: service_name || void 0,
          request_id: requestId,
          execution_id: executionId,
          request: { method: req.method, pathname },
          response: { status_code: response.status },
          execution_time_ms: Math.round(performance.now() - start),
        },
      })
    } catch (error) {
      logInternal('main', 'error', 'main worker failed to emit request log', error)
    }
    return response
  }

  if (req.method !== 'OPTIONS' && VERIFY_JWT) {
    const token = getAuthToken(req)
    if (typeof token !== 'string') {
      return logResponse(getAuthErrorResponse(token))
    }
    const authFailure = await isValidHybridJWT(token)
    if (authFailure) {
      return logResponse(getAuthErrorResponse(authFailure))
    }
  }

  if (!service_name || service_name === 'main') {
    return logResponse(
      getFunctionErrorResponse({
        code: RequestErrors.NotFound,
        message: 'Requested function was not found',
        status: 404,
      })
    )
  }

  const servicePath = \`/home/deno/functions/\${service_name}\`

  try {
    const serviceInfo = await Deno.stat(servicePath)
    if (!serviceInfo.isDirectory) {
      return logResponse(
        getFunctionErrorResponse({
          code: RequestErrors.NotFound,
          message: 'Requested function was not found',
          status: 404,
        })
      )
    }
  } catch (e) {
    if (e instanceof Deno.errors.NotFound) {
      return logResponse(
        getFunctionErrorResponse({
          code: RequestErrors.NotFound,
          message: 'Requested function was not found',
          status: 404,
        })
      )
    }
    logInternal('main', 'error', 'function dispatch failed', e)
    return logResponse(
      getFunctionErrorResponse({
        code: RequestErrors.BootError,
        message: 'Function failed to start (please check logs)',
        status: 503,
      })
    )
  }

  const memoryLimitMb = 256
  // Keep the wall clock above the 150s request idle timeout configured in Compose.
  const workerTimeoutMs = 400_000
  const requestAbsentTimeoutMs = 60_000
  const noModuleCache = false
  // Using a common Import Map for all functions 
  // to use a scope 'deno.json' it must be dinamically resolved base on the 'service_name'
  const importMapPath = \`/home/deno/functions/deno.jsonc\`
  // SUPABASE_FUNCTION_SLUG is listed after the container env snapshot so
  // nothing in it can shadow the value, and it is per-request because only this
  // worker knows which function the request resolved to.
  const envVarsObj = { ...Deno.env.toObject(), SUPABASE_FUNCTION_SLUG: service_name }
  const envVars = Object.keys(envVarsObj).map((k) => [k, envVarsObj[k]])

  let executionId: string | void

  const callWorker = async (req: Request, retriesLeft = MAX_WORKER_RETRIES): Promise<Response> => {
    executionId = void 0
    // Preserve the body before fetch() can consume it, even on a failed attempt.
    // Must run before \`new Request(req)\` below, which takes over the body.
    // The unread retry branch can buffer the entire body in main-worker memory,
    // even when the first attempt succeeds.
    const retryReq = retriesLeft > 0 ? req.clone() : null

    try {
      const worker = await EdgeRuntime.userWorkers.create({
        servicePath,
        memoryLimitMb,
        workerTimeoutMs,
        context: { supervisor: { requestAbsentTimeoutMs } },
        noModuleCache,
        importMapPath,
        envVars,
      })
      executionId = worker.key
      // Gateway-minted internal JWT is for this router only; never expose it to user functions.
      const userReq = new Request(req)
      userReq.headers.delete('sb-api-key')
      EdgeRuntime.applySupabaseTag(req, userReq)
      return handleWorkerResponse(await worker.fetch(userReq))
    } catch (e) {
      // Retirement rejects before dispatch, so user code has not run yet.
      if (e instanceof Deno.errors.WorkerAlreadyRetired && retryReq) {
        logInternal('main', 'warning', \`\${service_name}: worker retired before dispatch; retrying (\${retriesLeft} left)\`)
        // Request.clone() does not copy the tag that connects streaming to the client.
        EdgeRuntime.applySupabaseTag(req, retryReq)
        return await callWorker(retryReq, retriesLeft - 1)
      }

      logInternal('main', 'error', 'function dispatch failed', e)
      return getFunctionErrorResponse(resolveRuntimeError(e))
    }
  }

  let response: Response
  try {
    response = await callWorker(req)
  } catch (error) {
    // Also account for preparation failures outside callWorker's inner try.
    logInternal('main', 'error', 'request preparation failed', error)
    response = getFunctionErrorResponse(resolveRuntimeError(error))
  }

  // user_workers.js constructs a new Response before returning it.
  // Its headers are mutable; a response/body rebuild is unnecessary.
  if (executionId) {
    response.headers.set('x-deno-execution-id', executionId)
    const exposed = (response.headers.get('Access-Control-Expose-Headers') ?? '')
      .split(',').map((name) => name.trim()).filter(Boolean)
    if (!exposed.some((name) => name.toLowerCase() === 'x-deno-execution-id')) {
      exposed.push('x-deno-execution-id')
    }
    response.headers.set('Access-Control-Expose-Headers', exposed.join(', '))
  }

  return logResponse(response, executionId)
})
`;

// docker/volumes/functions/main/logging.ts
const FN_MAIN_LOGGING_TS = `type LogRecord = {
  stream: 'request' | 'runtime' | 'internal'
  msg: string
  metadata: object
  timestamp?: string
}

\x65xport function emitLog({ stream, msg, metadata, timestamp = new Date().toISOString() }: LogRecord): void {
  console.log(JSON.stringify({
    schema: 'supabase.edge.logs.v1',
    stream,
    timestamp,
    msg,
    metadata,
  }))
}

\x65xport function logInternal(
  component: 'main' | 'event-worker',
  level: 'info' | 'warning' | 'error',
  msg: string,
  error?: unknown,
): void {
  emitLog({
    stream: 'internal',
    msg,
    metadata: {
      component,
      level,
      ...(error !== void 0 && {
        error: error instanceof Error
          ? { name: error.name, message: error.message, stack: error.stack }
          : String(error),
      }),
    },
  })
}
`;

// docker/volumes/functions/main/memory-pressure.ts
const FN_MAIN_MEMORY_PRESSURE_TS = `import { logInternal } from './logging.ts'

const CHECK_INTERVAL_MS = 1_000
const PRESSURE_THRESHOLD = 0.8
const CLEANUP_TIMEOUT_MS = 1_000
const RETRY_INTERVAL_MS = 5_000

function parseBytes(value: string, minimum: number): number {
  const bytes = Number(value)
  if (!/^\\d+$/.test(value) || !Number.isSafeInteger(bytes) || bytes < minimum) {
    throw new Error('Invalid cgroup memory value')
  }
  return bytes
}

\x65xport function startMemoryPressureLoop(): void {
  let errorReported = false
  let activeReported = false

  const tick = async () => {
    let delay = CHECK_INTERVAL_MS
    try {
      const max = (await Deno.readTextFile('/sys/fs/cgroup/memory.max')).trim()
      if (max === 'max') {
        logInternal('main', 'warning', 'Memory pressure monitor disabled: a finite memory limit is required')
        return
      }
      const current = (await Deno.readTextFile('/sys/fs/cgroup/memory.current')).trim()
      const stat = await Deno.readTextFile('/sys/fs/cgroup/memory.stat')
      const limitBytes = parseBytes(max, 1)
      const currentBytes = parseBytes(current, 0)
      const inactiveFileBytes = parseBytes(stat.match(/^inactive_file[ \\t]+(\\S+)[ \\t]*$/m)?.[1] ?? '', 0)
      // Exclude inactive file cache that the kernel can reclaim under pressure.
      const workingSetBytes = Math.max(0, currentBytes - inactiveFileBytes)
      // Logged once so operators (and test-container-logs.sh) can confirm monitoring is on.
      if (!activeReported) {
        logInternal('main', 'info', \`Memory pressure monitor active (limit \${limitBytes} bytes)\`)
        activeReported = true
      }

      if (workingSetBytes / limitBytes >= PRESSURE_THRESHOLD) {
        delay = RETRY_INTERVAL_MS
        const acknowledged = await EdgeRuntime.userWorkers.tryCleanupIdleWorkers(CLEANUP_TIMEOUT_MS)
        EdgeRuntime.miCollect()
        if (acknowledged > 0) {
          logInternal(
            'main',
            'warning',
            \`Memory pressure: working set \${workingSetBytes} / \${limitBytes} bytes before cleanup; \` +
              \`\${acknowledged} worker(s) acknowledged retirement\`
          )
        }
      }
      errorReported = false
    } catch (error) {
      if (error instanceof Deno.errors.NotFound || error instanceof Deno.errors.PermissionDenied) {
        logInternal('main', 'warning', 'Memory pressure monitor disabled', error)
        return
      }
      delay = RETRY_INTERVAL_MS
      if (!errorReported) {
        logInternal('main', 'warning', 'Memory pressure monitor failed; retrying', error)
        errorReported = true
      }
    }
    // Schedule only after this cycle finishes: no overlapping work or queued ticks.
    setTimeout(() => void tick(), delay)
  }

  setTimeout(() => void tick(), CHECK_INTERVAL_MS)
}
`;

// docker/volumes/functions/main/metrics.ts
const FN_MAIN_METRICS_TS = `import { logInternal } from './logging.ts'

const SCRAPE_TIMEOUT_MS = 2_000
const FAILURE_LOG_INTERVAL_MS = 30_000

type CollectionResult =
  | { metrics: RuntimeMetrics }
  | { status: 500; error: unknown }
  | { status: 503 }

let pendingCollection: Promise<CollectionResult> | void
let nextFailureLogAt = 0

function collectMetrics(): Promise<CollectionResult> {
  if (pendingCollection) return pendingCollection

  let timeoutId: number | void
  const deadline = new Promise<CollectionResult>((resolve) => {
    timeoutId = setTimeout(() => resolve({ status: 503 }), SCRAPE_TIMEOUT_MS)
  })
  const operation = Promise.resolve()
    .then(() => EdgeRuntime.getRuntimeMetrics())
    .then<CollectionResult, CollectionResult>(
      (metrics) => ({ metrics }),
      (error) => ({ status: 500, error })
    )
    .finally(() => {
      clearTimeout(timeoutId)
      pendingCollection = void 0
    })

  // Keep sharing the result after a timeout until the native operation settles.
  pendingCollection = Promise.race([operation, deadline])
  return pendingCollection
}

type HeapWorker = 'main' | 'event'
type MetricSample = { value: number; worker?: HeapWorker }

function renderFamily(
  name: string,
  type: 'counter' | 'gauge',
  help: string,
  samples: MetricSample[]
): string {
  return [
    \`# HELP \${name} \${help}\`,
    \`# TYPE \${name} \${type}\`,
    ...samples.map(({ value, worker }) =>
      worker ? \`\${name}{worker="\${worker}"} \${value}\` : \`\${name} \${value}\`
    ),
  ].join('\\n')
}

function renderMetrics(metrics: RuntimeMetrics): string {
  const heaps: { worker: HeapWorker; stats: HeapStatistics }[] = [
    { worker: 'main', stats: metrics.mainWorkerHeapStats },
  ]
  if (metrics.eventWorkerHeapStats) {
    heaps.push({ worker: 'event', stats: metrics.eventWorkerHeapStats })
  }

  const families = [
    renderFamily(
      'edge_functions_in_flight_requests',
      'gauge',
      'Approximate number of outstanding runtime HTTP requests, including scrapes.',
      [{ value: Math.max(0, metrics.receivedRequestsCount - metrics.handledRequestsCount) }]
    ),
    renderFamily(
      'edge_functions_active_workers',
      'gauge',
      'User workers registered in the pool, including idle workers.',
      [{ value: metrics.activeUserWorkersCount }]
    ),
    renderFamily(
      'edge_functions_retired_workers_total',
      'counter',
      'Total user workers retired from the pool, across all reasons.',
      [{ value: metrics.retiredUserWorkersCount }]
    ),
    renderFamily(
      'edge_functions_received_requests_total',
      'counter',
      'Total HTTP requests accepted by the runtime, including scrapes.',
      [{ value: metrics.receivedRequestsCount }]
    ),
    renderFamily(
      'edge_functions_handled_requests_total',
      'counter',
      'Total HTTP requests marked handled by the runtime, including scrapes.',
      [{ value: metrics.handledRequestsCount }]
    ),
    renderFamily(
      'edge_functions_heap_used_bytes',
      'gauge',
      'V8 heap bytes in use by the main or event worker.',
      heaps.map(({ worker, stats }) => ({ worker, value: stats.usedHeapSize }))
    ),
    renderFamily(
      'edge_functions_heap_external_bytes',
      'gauge',
      'External memory bytes tracked by V8 for the main or event worker.',
      heaps.map(({ worker, stats }) => ({ worker, value: stats.externalMemory }))
    ),
  ]
  return families.join('\\n') + '\\n'
}

\x65xport async function handleMetricsRequest(request: Request): Promise<Response> {
  if (request.method !== 'GET') {
    return new Response(null, { status: 405, headers: { Allow: 'GET' } })
  }

  const result = await collectMetrics()
  if ('status' in result) {
    const now = performance.now()
    if (now >= nextFailureLogAt) {
      nextFailureLogAt = now + FAILURE_LOG_INTERVAL_MS
      if (result.status === 503) {
        logInternal('main', 'warning', 'Runtime metrics collection timed out')
      } else {
        logInternal('main', 'error', 'Runtime metrics collection failed', result.error)
      }
    }
    return new Response(null, { status: result.status })
  }

  return new Response(renderMetrics(result.metrics), {
    headers: { 'Content-Type': 'text/plain; version=0.0.4; charset=utf-8' },
  })
}
`;

// docker/volumes/functions/main/events/index.ts
const FN_MAIN_EVENTS_INDEX_TS = `import { emitLog, logInternal } from '../logging.ts'

// Event-worker protocol from supabase/edge-runtime (ext/event_worker/events.rs).
// The runtime supplies EventManager but does not publish ambient types for it.
type EventPayloads = {
  Boot: { boot_time: number }
  BootFailure: { msg: string }
  UncaughtException: { exception: string; cpu_time_used: number }
  Shutdown: { reason: string; cpu_time_used: number; memory_used: { total: number; heap: number; external: number } }
  Log: { msg: string; level: 'Debug' | 'Info' | 'Warning' | 'Error' }
}
type WorkerEvent = {
  [K in keyof EventPayloads]: {
    event_type: K
    event: EventPayloads[K]
    timestamp: string
    metadata?: { service_path?: string | null; execution_id?: string | null } | null
  }
}[keyof EventPayloads]
declare class EventManager {
  [Symbol.asyncIterator](): AsyncIterator<WorkerEvent | void>
}

const MAX_MESSAGE_LENGTH = 10_000
const MAX_LOGS_PER_FUNCTION_PER_WINDOW = 100
const THROTTLE_WINDOW_MS = 1_000

// Strip terminal CSI sequences (including colors) and OSC sequences (including links).
// An OSC body stops at the next ESC, so each OSC attempt scans only up to the next
// escape and the scan stays linear. Allowing ESC inside the body made a message of
// repeated unterminated \`ESC ]\` prefixes take quadratic time and stall the event worker.
// deno-lint-ignore no-control-regex
const ANSI_PATTERN = /(?:\\x1b\\][^\\x07\\x1b]*(?:\\x07|\\x1b\\\\))|(?:(?:\\x1b\\[|\\x9b)[0-?]*[ -/]*[@-~])/g

function sanitize(msg: string): string {
  const message = msg.replace(ANSI_PATTERN, '')
  // Do not emit an unmatched surrogate when truncating an astral character.
  const truncated = message.slice(0, MAX_MESSAGE_LENGTH).replace(/[\\uD800-\\uDBFF]$/, '')
  return message.length > MAX_MESSAGE_LENGTH ? \`\${truncated} ....[truncated]\` : truncated
}

function emit(msg: string, metadata: object, timestamp = new Date().toISOString()): void {
  emitLog({ stream: 'runtime', timestamp, msg: sanitize(msg), metadata })
}

interface ThrottleState {
  count: number
  dropped: number
}

const throttleState = new Map<string, ThrottleState>()

function allowLog(fn: string): boolean {
  let state = throttleState.get(fn)
  if (!state) {
    state = { count: 0, dropped: 0 }
    throttleState.set(fn, state)
    // A fixed window starting with this function's first log. The timer reports
    // drops without waiting for another event and releases inactive entries.
    setTimeout(() => {
      const completed = throttleState.get(fn)
      throttleState.delete(fn)
      if (!completed?.dropped) return
      try {
        emit(\`\${completed.dropped} log event(s) dropped due to throttling\`, {
          function_id: fn,
          event_type: 'Log',
          level: 'warning',
          dropped_count: completed.dropped,
          synthetic: true,
        })
      } catch (error) {
        logInternal('event-worker', 'error', 'event worker failed to report dropped logs', error)
      }
    }, THROTTLE_WINDOW_MS)
  }
  if (state.count >= MAX_LOGS_PER_FUNCTION_PER_WINDOW) {
    state.dropped++
    return false
  }
  state.count++
  return true
}

function extractFunctionName(servicePath?: string | null): string {
  return servicePath?.split('/').filter(Boolean).pop() || 'unknown'
}

// EventManager is supplied by Edge Runtime only in an event worker.
for await (const ev of new EventManager()) {
  if (!ev) continue
  try {
    const fn = extractFunctionName(ev.metadata?.service_path)
    const base = {
      function_id: fn,
      execution_id: ev.metadata?.execution_id,
      event_type: ev.event_type,
    }
    switch (ev.event_type) {
      case 'Boot':
        emit(\`booted (time: \${ev.event.boot_time}ms)\`, {
          ...base, level: 'info', boot_time: ev.event.boot_time,
        }, ev.timestamp)
        break
      case 'BootFailure':
        emit(ev.event.msg, { ...base, level: 'error' }, ev.timestamp)
        break
      case 'UncaughtException':
        emit(ev.event.exception, {
          ...base, level: 'error', cpu_time_used: ev.event.cpu_time_used,
        }, ev.timestamp)
        break
      case 'Shutdown': {
        const { reason, cpu_time_used, memory_used } = ev.event
        const level = reason === 'CPUTime' || reason === 'Memory' ? 'error' : 'info'
        emit(\`shutdown (\${reason})\`, {
          ...base, level, reason, cpu_time_used,
          memory_used: {
            total: memory_used.total,
            heap: memory_used.heap,
            external: memory_used.external,
          },
        }, ev.timestamp)
        break
      }
      case 'Log':
        if (allowLog(fn)) {
          emit(ev.event.msg, {
            ...base, level: String(ev.event.level ?? 'Info').toLowerCase(),
          }, ev.timestamp)
        }
        break
    }
  } catch (error) {
    logInternal('event-worker', 'error', 'event worker failed to process event', error)
  }
}

\x65xport {}
`;

// docker/volumes/functions/hello/index.ts
const FN_HELLO_INDEX_TS = `// An example function. Call it with the anon key:
//   curl -X POST https://<address>/functions/v1/hello -H "Authorization: Bearer <anon key>" -d '{"name":"Functions"}'
// Replace it, or add folders next to it: each folder is a function.

Deno.serve(async (req) => {
  let name = "world";
  try {
    const body = await req.json();
    if (body && typeof body.name === "string") name = body.name;
  } catch (_) { /* no body */ }
  return new Response(JSON.stringify({ message: "Hello " + name + "!" }), {
    headers: { "Content-Type": "application/json" },
  });
});
`;

// docker/volumes/functions/deno.jsonc
const FN_DENO_JSONC = `{
  "imports": {
    "@supabase/functions-js": "jsr:@supabase/functions-js@^2",
    "@supabase/server": "npm:@supabase/server@^1"
  }
}
`;
