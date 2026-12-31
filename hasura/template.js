// Hasura: Instant GraphQL and REST APIs over Postgres.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const services = [];
  services.push({ type: "postgres", data: { serviceName: db, version: "16" } });
  const app = { serviceName: name, image: input.image, port: 8080 };
  app.env = [
    "HASURA_GRAPHQL_METADATA_DATABASE_URL=${" + db + ".url}",
    "HASURA_GRAPHQL_DATABASE_URL=${" + db + ".url}",
    "HASURA_GRAPHQL_ENABLE_CONSOLE=true",
    "HASURA_GRAPHQL_DEV_MODE=false",
    "HASURA_GRAPHQL_ADMIN_SECRET=" + input.adminSecret,
    "HASURA_GRAPHQL_ENABLED_LOG_TYPES=startup, http-log, webhook-log, websocket-log",
  ].join("\n");
  services.push({ type: "app", data: app });
  return { services };
}
