// Docspell: Document archive with OCR.
export function generate(input, ctx) {
  const name = input.serviceName;
  const db = name + "-db";
  const ref = (key) => "${" + db + "." + key + "}";
  const worker = name + "-joex";
  const jdbc = "jdbc:postgresql://" + ref("host") + ":" + ref("port") + "/" + ref("database");
  const app = { serviceName: name, image: input.image, port: 7880 };
  app.env = [
    "TZ=" + input.timezone,
    "DOCSPELL_SERVER_BASE__URL=" + ctx.url(name),
    "DOCSPELL_SERVER_INTERNAL__URL=http://" + name + ":7880",
    "DOCSPELL_SERVER_BIND_ADDRESS=0.0.0.0",
    "DOCSPELL_SERVER_ADMIN__ENDPOINT_SECRET=" + ctx.randomString(40),
    "DOCSPELL_SERVER_AUTH_SERVER__SECRET=" + ctx.randomString(48),
    "DOCSPELL_SERVER_BACKEND_JDBC_URL=" + jdbc,
    "DOCSPELL_SERVER_BACKEND_JDBC_USER=" + ref("user"),
    "DOCSPELL_SERVER_BACKEND_JDBC_PASSWORD=" + ref("password"),
    "DOCSPELL_SERVER_BACKEND_SIGNUP_MODE=open",
    "DOCSPELL_SERVER_BACKEND_ADDONS_ENABLED=false",
    "DOCSPELL_SERVER_FULL__TEXT__SEARCH_ENABLED=true",
    "DOCSPELL_SERVER_FULL__TEXT__SEARCH_BACKEND=postgresql",
    "DOCSPELL_SERVER_FULL__TEXT__SEARCH_POSTGRESQL_USE__DEFAULT__CONNECTION=true",
  ].join("\n");
  const joex = { serviceName: worker, image: input.joexImage, port: 7878 };
  joex.env = [
    "TZ=" + input.timezone,
    "DOCSPELL_JOEX_APP__ID=joex1",
    "DOCSPELL_JOEX_PERIODIC__SCHEDULER_NAME=joex1",
    "DOCSPELL_JOEX_SCHEDULER_NAME=joex1",
    "DOCSPELL_JOEX_BASE__URL=http://" + worker + ":7878",
    "DOCSPELL_JOEX_BIND_ADDRESS=0.0.0.0",
    "DOCSPELL_JOEX_JDBC_URL=" + jdbc,
    "DOCSPELL_JOEX_JDBC_USER=" + ref("user"),
    "DOCSPELL_JOEX_JDBC_PASSWORD=" + ref("password"),
    "DOCSPELL_JOEX_CONVERT_HTML__CONVERTER=weasyprint",
    "DOCSPELL_JOEX_FULL__TEXT__SEARCH_ENABLED=true",
    "DOCSPELL_JOEX_FULL__TEXT__SEARCH_BACKEND=postgresql",
    "DOCSPELL_JOEX_FULL__TEXT__SEARCH_POSTGRESQL_USE__DEFAULT__CONNECTION=true",
  ].join("\n");
  return {
    services: [
      { type: "postgres", data: { serviceName: db, version: "17" } },
      { type: "app", data: app },
      { type: "app", data: joex },
    ],
  };
}
