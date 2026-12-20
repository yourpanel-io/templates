# YourPanel templates

The apps on the Templates page of YourPanel. Each folder here is one template: a ready-made app that installs into a project with its database, its volumes and an address.

Anyone can add a template or improve one. Changes are reviewed, checked automatically, and reach every panel within a few hours of being merged.

## A template is three files

```
my-app/
  meta.yaml          what it is: name, description, tags, links, what it needs
  form.schema.json   the form shown before installing
  template.js        turns the filled-in form into the services to create
```

[FORMAT.md](FORMAT.md) describes each of them in full.

## Adding a template

1. Get the tool for your computer from this repository's [releases](../../releases) and put it on your path as `yp-template`. It is built for Linux and macOS; on Windows, use it inside WSL.
2. Start from a working example:

   ```
   yp-template new my-app
   ```

3. Edit the three files in `my-app/`.
4. Check it the way the panel will use it:

   ```
   yp-template check my-app
   ```

5. Install it once on a panel of your own, with **Create from schema** on the Templates page, and see that the app comes up and keeps its data after a restart.
6. Open a pull request. [CONTRIBUTING.md](CONTRIBUTING.md) says what reviewers look for.

## How a template reaches a panel

When a pull request is merged, every template is checked again and the catalogue is published as one file. Panels download it four times a day, and at once when someone presses **Refresh** under Settings, Template sources. A panel keeps the last catalogue it downloaded, so it goes on working without a connection.

## What a template can and cannot do

A template describes services; it does not run on the server. `template.js` is run by the panel in a closed box with no files, no network and a time limit, and all it can do is return a list of services. The panel then creates those services the same way it would if a person had filled in the forms, with the same limits.

## Licence

The templates are under the MIT licence, see [LICENSE](LICENSE). The apps they install have licences of their own, named in each `meta.yaml`.

## Logos

The logos in the template folders belong to their projects and are shown only to name them. Those that come from the Simple Icons collection are in the public domain as drawings (CC0); the marks themselves remain trademarks of their owners. To have a logo changed or removed, open an issue.
