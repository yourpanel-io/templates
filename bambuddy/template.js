// Bambuddy: Bambu Lab printer management.
export function generate(input, ctx) {
  const name = input.serviceName;
  // Sign-in is off until someone turns it on, so it is turned on at the first start.
  const setup = [
    "import json, os, time, urllib.error, urllib.request",
    "body = json.dumps({'auth_enabled': True, 'admin_username': 'admin', 'admin_password': os.environ['BAMBUDDY_ADMIN_PASSWORD']}).encode()",
    "for i in range(300):",
    "    try:",
    "        req = urllib.request.Request('http://127.0.0.1:8000/api/v1/auth/setup', body, {'Content-Type': 'application/json'})",
    "        urllib.request.urlopen(req, timeout=30)",
    "        break",
    "    except urllib.error.HTTPError as e:",
    "        if e.code == 403: break",
    "        time.sleep(2)",
    "    except OSError:",
    "        time.sleep(2)",
  ].join("\n");
  const app = { serviceName: name, image: input.image, port: 8000 };
  app.command = 'python3 -c "' + setup.replace(/"/g, '\\"') + '" & exec /usr/local/bin/docker-entrypoint.sh ' +
    "uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --loop asyncio --timeout-graceful-shutdown 5";
  app.env = [
    "BAMBUDDY_ADMIN_PASSWORD=" + ctx.randomPassword(20) + "-aZ7",
    "TZ=UTC",
  ].join("\n");
  app.mounts = [
    { name: "data", mountPath: "/app/data", sizeGB: 10 },
    { name: "logs", mountPath: "/app/logs", sizeGB: 1 },
  ];
  return { services: [{ type: "app", data: app }] };
}
