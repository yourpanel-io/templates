# The template format

A template is a folder named after the template (lowercase letters, digits and hyphens, starting with a letter, at most 40 characters) holding three files, and a logo where there is one.

## meta.yaml

```yaml
slug: ghost                       # the folder's name
name: "Ghost"
description: "Publishing and newsletters"     # a label: a few words, no full stop
about: "A publishing platform for blogs, newsletters and paid memberships."
version: 1.0.0                    # the template's own version; raise it with every change
tags: ["CMS"]                     # at least one; reuse the tags other templates have
license: "MIT"                    # the app's licence
links:                            # https only
  - { label: "Website", url: "https://ghost.org" }
  - { label: "Documentation", url: "https://docs.ghost.org" }
  - { label: "Source code", url: "https://github.com/TryGhost/Ghost" }
needs: { cpu: "0.5", memoryMB: 768, diskGB: 7 }      # roughly, once running
check: { path: "/", status: [200] }                   # how to tell the installed app answers
notes: "Create the admin account at /ghost on the address."   # shown after installing
```

`slug`, `name`, `description`, `version` and one tag are required. `check` may also name a `service` (when the plan has several apps) and text the page `contains`. Unknown keys are refused.

## form.schema.json

The form shown before installing, as JSON Schema: an object whose `properties` are the fields, in the order they appear on screen.

```json
{
  "type": "object",
  "required": ["serviceName"],
  "properties": {
    "serviceName": { "type": "string", "title": "Service name", "default": "ghost", "x-serviceName": true, "maxLength": 36 },
    "image": { "type": "string", "title": "Image", "default": "ghost:5.118", "x-advanced": true }
  }
}
```

A field has a `type` (`string`, `integer`, `number` or `boolean`) and a `title`, and may have `description`, `default`, `enum`, `pattern`, `minLength`, `maxLength`, `minimum` and `maximum`. A few hints go beyond JSON Schema:

| Hint | What it does |
|---|---|
| `"x-serviceName": true` | The field names a service: it follows a name's rules. Every template has `serviceName`. |
| `"x-advanced": true` | Shown under "Advanced". Use it for everything most people leave alone, such as the image. |
| `"x-secret": true` | Shown as a password field. |
| `"x-generate": "password"` | When left empty, the panel fills in a random value. |
| `"x-enumTitles": [...]` | Names for the choices of `enum`, in the same order. |
| `"x-showIf": { "field": value }` | Shown only while another field has that value. |

Field names are letters and digits, starting with a letter. Every required field needs a default, unless it is something only the person can know, such as an email address.

## template.js

One exported function. It is given what the form holds and returns the services to create, in order.

```js
export function generate(input, ctx) {
  const name = input.serviceName;
  const domain = ctx.domain(name);
  const db = name + "-db";
  const services = [];

  services.push({ type: "mysql", data: { serviceName: db, version: "8.4" } });

  const app = { serviceName: name, image: input.image, port: 2368 };
  app.env = [
    "url=https://" + domain,
    "database__connection__host=${" + db + ".host}",
    "database__connection__password=${" + db + ".password}",
  ].join("\n");
  app.mounts = [{ name: "content", mountPath: "/var/lib/ghost/content", sizeGB: 5 }];
  services.push({ type: "app", data: app });

  return { services };
}
```

### What `ctx` offers

| | |
|---|---|
| `ctx.domain(name)` | The address the service `name` will get, without `https://`. |
| `ctx.url(name)` | The same, with `https://`. |
| `ctx.randomPassword(length)` | A random value, 24 characters unless a length is given. |
| `ctx.randomString(length)` | A random value, 32 characters unless a length is given. |
| `ctx.projectName` | The project the template is being installed into. |

The script has the JavaScript language and nothing else: no files, no network, no timers, no imports. It has two seconds.

### Services

A plan holds at most 20 services. A service's `type` is `app`, `postgres`, `mysql`, `mariadb`, `mongo` or `redis`.

**app**

| Field | |
|---|---|
| `serviceName` | Required. One app is named after the form's `serviceName`. |
| `image` | Required. With its version. |
| `port` | Where the app listens. With it the service gets an address. |
| `env` | Lines of `NAME=value`, joined with `\n`. |
| `command` | Replaces the image's command. |
| `mounts` | Volumes: `{ name, mountPath, sizeGB }`. Add `shared: true` to let every replica use the volume at once, so the service can run more than one replica straight after install. See "Shared volumes" in CONTRIBUTING.md for when that is allowed. |
| `files` | Text files put into the container: `{ path, content }`, such as a configuration file the app reads when it starts. Up to 20 files, 512 KB together. A file can't sit where a volume is mounted. |

**postgres, mysql, mariadb, mongo, redis**

| Field | |
|---|---|
| `serviceName` | Required. |
| `version` | The engine's version. Left out, the panel's default is used. |
| `databaseName`, `user` | Left out, the panel names them. |
| `password` | Best left out: the panel makes one. |
| `storageGB` | The disk's size. |

### Referring to a database

An app's environment refers to a database of the same plan instead of copying its details: `${name.url}`, `${name.host}`, `${name.port}`, `${name.user}`, `${name.password}`, `${name.database}`. The panel fills them in, and keeps them right if the password is changed later.

## logo.svg or logo.png

Optional. The app's logo, shown on the template's card and its install page; without one the panel shows the name's first letters.

- `logo.svg` (preferred) or `logo.png`, at most 200 KB. A PNG is square, at least 128 by 128.
- It is drawn on a white tile, 24 to 28 points wide. Use the app's mark alone, not the mark with its name beside it.
- An SVG is one `<svg>` element holding a drawing and nothing else: no scripts, styles, links, embedded images or anything loaded from elsewhere. The check refuses those.
- Use the project's own logo, from the project itself, and only where its licence or brand guidelines allow showing it to name the project. Logos stay the property of their owners.

## Checking

```
yp-template check            # every template
yp-template check my-app     # one
```

The check loads the three files, fills the form from its defaults (an email field gets an example address), runs the script, and looks at the plan: names are valid and used once, an app is named after `serviceName`, environment lines are `NAME=value`, references point at databases of the plan, volumes have a size and a path. It is the check that runs on every pull request.
