// Dify: build AI apps, agents and workflows.
//
// The parts of Dify's own compose file: the API, its websocket server for
// editing workflows together, the Celery worker and scheduler, the web front
// end, the code sandbox, the plugin daemon, the agent backend with its shell
// sandbox, two outbound proxies, Weaviate for vectors, Postgres and Redis.
// One proxy, named after the service, is the only part with an address; it
// routes each path to the part that serves it, as Dify's nginx does.
//
// Dify keeps uploaded and generated files in one storage that the API and the
// worker both use. Services here do not share volumes, so the files go to an
// S3-compatible store of the plan instead of a folder.
export function generate(input, ctx) {
  const name = input.serviceName;
  const n = (part) => name + "-" + part;
  const ref = (service, key) => "${" + service + "." + key + "}";
  const url = ctx.url(name);
  const tag = input.version;

  const db = n("db");
  const pluginDb = n("plugins-db");
  const redis = n("redis");
  const api = n("api");
  const ws = n("ws");
  const web = n("web");
  const sandbox = n("sandbox");
  const ssrf = n("ssrf");
  const plugins = n("plugins");
  const agent = n("agent");
  const agentSandbox = n("agent-sandbox");
  const agentSsrf = n("agent-ssrf");
  const weaviate = n("weaviate");
  const storage = n("storage");

  // Shared secrets.
  const secretKey = ctx.randomString(48);
  const pluginDaemonKey = ctx.randomString(48);
  const innerApiKey = ctx.randomString(48);
  const sandboxKey = ctx.randomString(32);
  const weaviateKey = ctx.randomString(32);
  const agentToken = ctx.randomString(48);
  const shellToken = ctx.randomString(64);
  const storageKey = ctx.randomString(20);
  const storageSecret = ctx.randomString(40);
  // The agent backend wants 32 bytes as unpadded base64url: 43 characters,
  // the last of which carries only four bits.
  const agentServerSecret = ctx.randomString(42) + "AEIMQUYcgkosw048"[ctx.randomString(1).charCodeAt(0) % 16];

  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "17", databaseName: "dify", storageGB: 5 } });
  services.push({ type: "postgres", data: { serviceName: pluginDb, version: "17", databaseName: "dify_plugin", storageGB: 2 } });
  services.push({ type: "redis", data: { serviceName: redis, version: "7.4", storageGB: 1 } });

  // Vectors for knowledge bases. Dify's compose file uses Weaviate by default.
  const vectors = { serviceName: weaviate, image: input.vectorImage };
  vectors.env = [
    "PERSISTENCE_DATA_PATH=/var/lib/weaviate",
    "QUERY_DEFAULTS_LIMIT=25",
    "DEFAULT_VECTORIZER_MODULE=none",
    "CLUSTER_HOSTNAME=node1",
    "AUTHENTICATION_ANONYMOUS_ACCESS_ENABLED=false",
    "AUTHENTICATION_APIKEY_ENABLED=true",
    "AUTHENTICATION_APIKEY_ALLOWED_KEYS=" + weaviateKey,
    "AUTHENTICATION_APIKEY_USERS=dify",
    "AUTHORIZATION_ADMINLIST_ENABLED=true",
    "AUTHORIZATION_ADMINLIST_USERS=dify",
    "DISABLE_TELEMETRY=true",
    "ENABLE_TOKENIZER_GSE=false",
    "ENABLE_TOKENIZER_GSE_CH=true",
    "ENABLE_TOKENIZER_KAGOME_JA=false",
    "ENABLE_TOKENIZER_KAGOME_KR=false",
  ].join("\n");
  // The Chinese tokenizer finds its dictionaries relative to this folder.
  vectors.command = "cd /go/pkg/mod && exec /bin/weaviate --host 0.0.0.0 --port 8080 --scheme http";
  vectors.mounts = [{ name: "data", mountPath: "/var/lib/weaviate", sizeGB: 5 }];
  services.push({ type: "app", data: vectors });

  // Uploaded documents, images and generated files. Dify creates the bucket.
  const files = { serviceName: storage, image: input.storageImage };
  files.env = [
    "RUSTFS_ACCESS_KEY=" + storageKey,
    "RUSTFS_SECRET_KEY=" + storageSecret,
    "RUSTFS_CONSOLE_ENABLE=false",
    "RUSTFS_CHECK_UPDATE=false",
    "RUSTFS_OBS_LOG_DIRECTORY=",
  ].join("\n");
  files.mounts = [{ name: "data", mountPath: "/data", sizeGB: 10 }];
  services.push({ type: "app", data: files });

  // Outbound proxies. Dify sends the requests that apps and code make through
  // Squid, which refuses private addresses so that they cannot reach the
  // services here. The values are those of Dify's squid templates.
  const squidCommon = [
    "acl client_localnet src 0.0.0.1-0.255.255.255",
    "acl client_localnet src 10.0.0.0/8",
    "acl client_localnet src 100.64.0.0/10",
    "acl client_localnet src 169.254.0.0/16",
    "acl client_localnet src 172.16.0.0/12",
    "acl client_localnet src 192.168.0.0/16",
    "acl client_localnet src fc00::/7",
    "acl client_localnet src fe80::/10",
    "acl to_private_networks dst 0.0.0.0/8",
    "acl to_private_networks dst 10.0.0.0/8",
    "acl to_private_networks dst 100.64.0.0/10",
    "acl to_private_networks dst 127.0.0.0/8",
    "acl to_private_networks dst 169.254.0.0/16",
    "acl to_private_networks dst 172.16.0.0/12",
    "acl to_private_networks dst 192.168.0.0/16",
    "acl to_private_networks dst 224.0.0.0/4",
    "acl to_private_networks dst 240.0.0.0/4",
    "acl to_private_networks dst ::/128",
    "acl to_private_networks dst ::1/128",
    "acl to_private_networks dst ::ffff:0:0/96",
    "acl to_private_networks dst ::/96",
    "acl to_private_networks dst fc00::/7",
    "acl to_private_networks dst fe80::/10",
    "acl SSL_ports port 443",
    "acl Safe_ports port 80",
    "acl Safe_ports port 21",
    "acl Safe_ports port 443",
    "acl Safe_ports port 70",
    "acl Safe_ports port 210",
    "acl Safe_ports port 1025-65535",
    "acl Safe_ports port 280",
    "acl Safe_ports port 488",
    "acl Safe_ports port 591",
    "acl Safe_ports port 777",
    "acl CONNECT method CONNECT",
    "tcp_outgoing_address 0.0.0.0",
    // Short names such as this plan's services are looked up in the project.
    "dns_defnames on",
    "coredump_dir /var/spool/squid",
    "refresh_pattern ^ftp: 1440 20% 10080",
    "refresh_pattern ^gopher: 1440 0% 1440",
    "refresh_pattern -i (/cgi-bin/|\\?) 0 0% 0",
    "refresh_pattern . 0 20% 4320",
    "client_request_buffer_max_size 100 MB",
    "max_filedescriptors 65536",
    "connect_timeout 30 seconds",
    "request_timeout 2 minutes",
    "read_timeout 2 minutes",
    "client_lifetime 5 minutes",
    "shutdown_lifetime 30 seconds",
    "server_persistent_connections on",
    "client_persistent_connections on",
    "persistent_request_timeout 30 seconds",
    "pconn_timeout 1 minute",
    "client_db on",
    "server_idle_pconn_timeout 2 minutes",
    "client_idle_pconn_timeout 2 minutes",
    "quick_abort_min 16 KB",
    "quick_abort_max 16 MB",
    "quick_abort_pct 95",
    "memory_cache_mode disk",
    "cache_mem 256 MB",
    "maximum_object_size_in_memory 512 KB",
    "dns_timeout 30 seconds",
    "dns_retransmit_interval 5 seconds",
    "logformat dify_log %ts.%03tu %6tr %>a %Ss/%03>Hs %<st %rm %ru %[un %Sh/%<a %mt",
    "access_log daemon:/var/log/squid/access.log dify_log",
    "logfile_rotate 10",
    "http_port 3128",
  ];
  const squid = squidCommon.concat([
    "acl allowed_domains dstdomain .marketplace.dify.ai",
    "http_access deny !Safe_ports",
    "http_access deny CONNECT !SSL_ports",
    "http_access allow localhost manager",
    "http_access deny manager",
    "http_access deny to_private_networks",
    "http_access allow allowed_domains",
    "http_access allow client_localnet",
    "http_access allow localhost",
    "http_access deny all",
    "",
  ]).join("\n");
  services.push({ type: "app", data: {
    serviceName: ssrf,
    image: input.squidImage,
    files: [{ path: "/etc/squid/squid.conf", content: squid }],
  } });
  // The agent's shell sandbox may reach the internet, the agent backend's
  // stub and the API's signed file links, and nothing else of the plan.
  const agentSquid = squidCommon.concat([
    "acl dst_agent_backend dstdomain " + agent,
    "acl dst_dify_api dstdomain " + api,
    "acl path_files urlpath_regex -i ^/files/",
    "acl path_agent_stub urlpath_regex -i ^/agent-stub/",
    "http_access deny !Safe_ports",
    "http_access deny CONNECT !SSL_ports",
    "http_access allow dst_agent_backend path_agent_stub",
    "http_access allow dst_dify_api path_files",
    "http_access deny to_private_networks",
    "http_access allow all",
    "",
  ]).join("\n");
  services.push({ type: "app", data: {
    serviceName: agentSsrf,
    image: input.squidImage,
    files: [{ path: "/etc/squid/squid.conf", content: agentSquid }],
  } });

  // Runs the Python and JavaScript of code nodes. It starts as root and
  // drops to its own user, inside a chroot and a seccomp filter, for each run.
  services.push({ type: "app", data: {
    serviceName: sandbox,
    image: input.sandboxImage,
    env: [
      "API_KEY=" + sandboxKey,
      "GIN_MODE=release",
      "WORKER_TIMEOUT=15",
      "ENABLE_NETWORK=true",
      "HTTP_PROXY=http://" + ssrf + ":3128",
      "HTTPS_PROXY=http://" + ssrf + ":3128",
      "SANDBOX_PORT=8194",
    ].join("\n"),
  } });

  // What the API, its websocket server, the worker and the scheduler share.
  const redisUrl = ref(redis, "url");
  const shared = [
    "SECRET_KEY=" + secretKey,
    "CONSOLE_API_URL=" + url,
    "CONSOLE_WEB_URL=" + url,
    "SERVICE_API_URL=" + url,
    "APP_API_URL=" + url,
    "APP_WEB_URL=" + url,
    "FILES_URL=" + url,
    "INTERNAL_FILES_URL=http://" + api + ":5001",
    "TRIGGER_URL=" + url,
    "ENDPOINT_URL_TEMPLATE=" + url + "/e/{hook_id}",
    "CONSOLE_CORS_ALLOW_ORIGINS=*",
    "RESPECT_XFORWARD_HEADERS_ENABLED=true",
    "GUNICORN_TIMEOUT=360",
    "CELERY_WORKER_AMOUNT=4",
    "DB_TYPE=postgresql",
    "DB_HOST=" + ref(db, "host"),
    "DB_PORT=" + ref(db, "port"),
    "DB_USERNAME=" + ref(db, "user"),
    "DB_PASSWORD=" + ref(db, "password"),
    "DB_DATABASE=" + ref(db, "database"),
    "REDIS_HOST=" + ref(redis, "host"),
    "REDIS_PORT=" + ref(redis, "port"),
    "REDIS_PASSWORD=" + ref(redis, "password"),
    "REDIS_KEEPALIVE=true",
    "CELERY_BROKER_URL=" + redisUrl + "/1",
    "STORAGE_TYPE=s3",
    "S3_ENDPOINT=http://" + storage + ":9000",
    "S3_REGION=us-east-1",
    "S3_BUCKET_NAME=dify",
    "S3_ACCESS_KEY=" + storageKey,
    "S3_SECRET_KEY=" + storageSecret,
    "S3_ADDRESS_STYLE=path",
    "S3_USE_AWS_MANAGED_IAM=false",
    "VECTOR_STORE=weaviate",
    "WEAVIATE_ENDPOINT=http://" + weaviate + ":8080",
    "WEAVIATE_GRPC_ENDPOINT=grpc://" + weaviate + ":50051",
    "WEAVIATE_API_KEY=" + weaviateKey,
    "CODE_EXECUTION_ENDPOINT=http://" + sandbox + ":8194",
    "CODE_EXECUTION_API_KEY=" + sandboxKey,
    "SSRF_PROXY_HTTP_URL=http://" + ssrf + ":3128",
    "SSRF_PROXY_HTTPS_URL=http://" + ssrf + ":3128",
    "PLUGIN_DAEMON_URL=http://" + plugins + ":5002",
    "PLUGIN_DAEMON_KEY=" + pluginDaemonKey,
    "PLUGIN_DAEMON_TIMEOUT=600.0",
    "PLUGIN_MAX_PACKAGE_SIZE=52428800",
    "INNER_API_KEY_FOR_PLUGIN=" + innerApiKey,
    "AGENT_BACKEND_BASE_URL=http://" + agent + ":5050",
    "AGENT_BACKEND_API_TOKEN=" + agentToken,
    "DIFY_AGENT_API_TOKEN=" + agentToken,
    "ENABLE_DIFY_BUILDER_RECONCILER=false",
    "DEEPEVAL_DISABLE_DOTENV=1",
    "DEEPEVAL_TELEMETRY_OPT_OUT=1",
  ];
  if (input.initPassword) {
    shared.push("INIT_PASSWORD=" + input.initPassword);
  }
  const backend = "langgenius/dify-api:" + tag;

  // The API updates the database to its version each time it starts; the
  // others wait for it by restarting until the tables are there.
  services.push({ type: "app", data: {
    serviceName: api,
    image: backend,
    env: shared.concat(["MODE=api", "MIGRATION_ENABLED=true", "SERVER_WORKER_CLASS=gevent"]).join("\n"),
  } });
  services.push({ type: "app", data: {
    serviceName: ws,
    image: backend,
    env: shared.concat([
      "MODE=api",
      "MIGRATION_ENABLED=false",
      "SERVER_WORKER_AMOUNT=1",
      "SERVER_WORKER_CLASS=geventwebsocket.gunicorn.workers.GeventWebSocketWorker",
      "SERVER_WORKER_CONNECTIONS=1000",
    ]).join("\n"),
  } });
  services.push({ type: "app", data: {
    serviceName: n("worker"),
    image: backend,
    env: shared.concat(["MODE=worker", "MIGRATION_ENABLED=false"]).join("\n"),
  } });
  services.push({ type: "app", data: {
    serviceName: n("beat"),
    image: backend,
    env: shared.concat(["MODE=beat", "MIGRATION_ENABLED=false"]).join("\n"),
  } });

  // Runs plugins: model providers, tools and triggers. It keeps them, and the
  // Python environments they install, in its home folder.
  const daemon = { serviceName: plugins, image: input.pluginDaemonImage };
  daemon.env = [
    "SERVER_PORT=5002",
    "SERVER_KEY=" + pluginDaemonKey,
    "DB_TYPE=postgresql",
    "DB_HOST=" + ref(pluginDb, "host"),
    "DB_PORT=" + ref(pluginDb, "port"),
    "DB_USERNAME=" + ref(pluginDb, "user"),
    "DB_PASSWORD=" + ref(pluginDb, "password"),
    "DB_DATABASE=" + ref(pluginDb, "database"),
    "DB_SSL_MODE=disable",
    "REDIS_HOST=" + ref(redis, "host"),
    "REDIS_PORT=" + ref(redis, "port"),
    "REDIS_PASSWORD=" + ref(redis, "password"),
    "DIFY_INNER_API_URL=http://" + api + ":5001",
    "DIFY_INNER_API_KEY=" + innerApiKey,
    "PLUGIN_REMOTE_INSTALLING_HOST=0.0.0.0",
    "PLUGIN_REMOTE_INSTALLING_PORT=5003",
    "PLUGIN_STORAGE_TYPE=local",
    "PLUGIN_STORAGE_LOCAL_ROOT=/home/dify/storage",
    "PLUGIN_WORKING_PATH=/home/dify/storage/cwd",
    "PLUGIN_INSTALLED_PATH=plugin",
    "PLUGIN_PACKAGE_CACHE_PATH=plugin_packages",
    "PLUGIN_MEDIA_CACHE_PATH=assets",
    "FORCE_VERIFYING_SIGNATURE=true",
    "PYTHON_ENV_INIT_TIMEOUT=120",
    "PLUGIN_MAX_EXECUTION_TIMEOUT=600",
    "MAX_PLUGIN_PACKAGE_SIZE=52428800",
    "PLUGIN_STDIO_BUFFER_SIZE=1024",
    "PLUGIN_STDIO_MAX_BUFFER_SIZE=5242880",
    "PPROF_ENABLED=false",
  ].join("\n");
  daemon.mounts = [{ name: "data", mountPath: "/home/dify", sizeGB: 5 }];
  services.push({ type: "app", data: daemon });

  // The agent backend and the sandbox where agents run shell commands.
  services.push({ type: "app", data: {
    serviceName: agent,
    image: "langgenius/dify-agent-backend:" + tag,
    env: [
      "DIFY_AGENT_API_TOKEN=" + agentToken,
      "DIFY_AGENT_REDIS_URL=" + redisUrl + "/2",
      "DIFY_AGENT_PLUGIN_DAEMON_URL=http://" + plugins + ":5002",
      "DIFY_AGENT_PLUGIN_DAEMON_API_KEY=" + pluginDaemonKey,
      "DIFY_AGENT_INNER_API_URL=http://" + api + ":5001",
      "DIFY_AGENT_INNER_API_KEY=" + innerApiKey,
      "DIFY_AGENT_RUNTIME_BACKEND=local",
      "DIFY_AGENT_LOCAL_SANDBOX_ENDPOINT=http://" + agentSandbox + ":5004",
      "DIFY_AGENT_LOCAL_SANDBOX_AUTH_TOKEN=" + shellToken,
      "DIFY_AGENT_SANDBOX_FILES_BASE_URL=http://" + api + ":5001",
      "DIFY_AGENT_STUB_API_BASE_URL=http://" + agent + ":5050/agent-stub",
      "DIFY_AGENT_SERVER_SECRET_KEY=" + agentServerSecret,
    ].join("\n"),
  } });
  const shell = { serviceName: agentSandbox, image: "langgenius/dify-agent-local-sandbox:" + tag };
  shell.env = [
    "SHELLCTL_AUTH_TOKEN=" + shellToken,
    "HTTP_PROXY=http://" + agentSsrf + ":3128",
    "HTTPS_PROXY=http://" + agentSsrf + ":3128",
    "NO_PROXY=localhost,127.0.0.1",
  ].join("\n");
  shell.command = "exec /usr/bin/tini -g -- shellctl serve --listen 0.0.0.0:5004 --require-auth-token";
  shell.mounts = [
    { name: "home", mountPath: "/home/dify", sizeGB: 2 },
    { name: "workspace", mountPath: "/workspace", sizeGB: 2 },
  ];
  services.push({ type: "app", data: shell });

  services.push({ type: "app", data: {
    serviceName: web,
    image: "langgenius/dify-web:" + tag,
    env: [
      "CONSOLE_API_URL=" + url,
      "CONSOLE_WEB_URL=" + url,
      "APP_API_URL=" + url,
      "APP_WEB_URL=" + url,
      "SERVER_CONSOLE_API_URL=http://" + api + ":5001",
      "NEXT_PUBLIC_SOCKET_URL=wss://" + ctx.domain(name),
      "MARKETPLACE_API_URL=https://marketplace.dify.ai",
      "MARKETPLACE_URL=https://marketplace.dify.ai",
      "LOOP_NODE_MAX_COUNT=100",
      "MAX_TOOLS_NUM=10",
      "MAX_PARALLEL_LIMIT=10",
      "MAX_ITERATIONS_NUM=99",
      "MAX_TREE_DEPTH=50",
      "TEXT_GENERATION_TIMEOUT_MS=60000",
      "ALLOW_UNSAFE_DATA_SCHEME=false",
      "INDEXING_MAX_SEGMENTATION_TOKENS_LENGTH=4000",
      "ALLOW_EMBED=false",
      "TOP_K_MAX_VALUE=10",
      "ENABLE_WEBSITE_JINAREADER=true",
      "ENABLE_WEBSITE_FIRECRAWL=true",
      "ENABLE_WEBSITE_WATERCRAWL=true",
      "NEXT_PUBLIC_ENABLE_AGENT_V2=true",
    ].join("\n"),
  } });

  // The proxy, with the routes of Dify's nginx. Services here have no fixed
  // address (each name points at its pod, which changes when the pod is
  // replaced), so nginx looks every name up again as it goes, through the
  // cluster's resolver, with the project's own domain after it. Both are
  // read from the pod when it starts.
  const pass = (upstream, extra) => [
    "    set $upstream " + upstream + ";",
    "    proxy_pass http://$upstream;",
    "    proxy_set_header Host $dify_request_host;",
    "    proxy_set_header X-Forwarded-For $dify_forwarded_for;",
    "    proxy_set_header X-Forwarded-Proto $dify_forwarded_proto;",
    "    proxy_set_header X-Forwarded-Port $dify_forwarded_port;",
    "    proxy_http_version 1.1;",
  ].concat(extra || ["    proxy_set_header Connection \"\";"]).concat([
    "    proxy_buffering off;",
    "    proxy_read_timeout 3600s;",
    "    proxy_send_timeout 3600s;",
  ]);
  const apiAt = api + ".@SUFFIX@:5001";
  const location = (path, upstream, extra) => ["  location " + path + " {"].concat(pass(upstream, extra), ["  }"]);
  const conf = [
    // The panel's router ends https in front of this proxy and says so.
    "map $http_host $dify_request_host {",
    "  default $http_host;",
    "  \"\" $host;",
    "}",
    "map $http_x_forwarded_proto $dify_forwarded_proto {",
    "  default $http_x_forwarded_proto;",
    "  \"\" https;",
    "}",
    "map $http_x_forwarded_port $dify_forwarded_port {",
    "  default $http_x_forwarded_port;",
    "  \"\" 443;",
    "}",
    "map $http_x_forwarded_for $dify_forwarded_for {",
    "  default $http_x_forwarded_for;",
    "  \"\" $remote_addr;",
    "}",
    "server {",
    "  listen 80;",
    "  server_name _;",
    "  resolver @RESOLVER@ valid=10s ipv6=off;",
    "  client_max_body_size 100M;",
    "  keepalive_timeout 65;",
  ].concat(
    location("/console/api", apiAt),
    location("/api", apiAt),
    location("/socket.io/", ws + ".@SUFFIX@:5001", [
      "    proxy_set_header Upgrade $http_upgrade;",
      "    proxy_set_header Connection \"upgrade\";",
      "    proxy_cache_bypass $http_upgrade;",
    ]),
    location("/v1", apiAt),
    location("/openapi", apiAt),
    location("/files", apiAt),
    location("/e/", plugins + ".@SUFFIX@:5002", [
      "    proxy_set_header Dify-Hook-Url $dify_forwarded_proto://$host$request_uri;",
      "    proxy_set_header Connection \"\";",
    ]),
    location("/mcp", apiAt),
    location("/.well-known/oauth-protected-resource", apiAt),
    location("/.well-known/oauth-authorization-server", apiAt),
    location("/triggers", apiAt),
    location("/callbacks/human-input/v2/im/", apiAt),
    location("/", web + ".@SUFFIX@:3000"),
    ["}", ""],
  ).join("\n");
  const proxy = { serviceName: name, image: input.proxyImage, port: 80 };
  proxy.files = [{ path: "/etc/nginx/dify.conf.template", content: conf }];
  proxy.command = [
    "r=$(sed -n 's/^nameserver[[:space:]]*\\([^[:space:]]*\\).*/\\1/p' /etc/resolv.conf | head -n 1)",
    "case \"$r\" in *:*) r=\"[$r]\";; esac",
    "s=$(sed -n 's/^search[[:space:]]*\\([^[:space:]]*\\).*/\\1/p' /etc/resolv.conf | head -n 1)",
    "sed -e \"s/@RESOLVER@/$r/\" -e \"s/@SUFFIX@/$s/g\" /etc/nginx/dify.conf.template > /etc/nginx/conf.d/default.conf",
    "exec nginx -g 'daemon off;'",
  ].join(" && ");
  services.push({ type: "app", data: proxy });

  return { services };
}
