# Contributing a template

Thank you for adding to the catalogue. This page says what makes a template mergeable, so that a review is short.

## Before opening a pull request

- `yp-template check` passes for your template.
- You installed it on a panel and the app works: the first page loads, you can sign in or create the first account, and what you saved is still there after restarting the service.
- The folder holds `meta.yaml`, `form.schema.json` and `template.js`, and nothing else.

## What reviewers look for

**It installs with no decisions.** Every field of the form has a default that works. Someone who presses Install without reading gets a running app.

**Versions are named.** An image says which version it is (`ghost:5.118`, not `ghost` or `ghost:latest`), so that the template installs the same thing next month. Raise `version` in `meta.yaml` whenever the template changes.

**Data is kept.** Everything the app writes that matters is on a volume or in a database of the plan. A template that loses data on restart is not merged.

**Shared volumes only where it is safe.** A volume is for one replica unless it says `shared: true`. Mark a volume as shared only when all of this holds:

- It holds plain files (uploads, media, a site's pages), never a database file. SQLite, or any embedded database, in a shared volume is corrupted by the second replica.
- The app is made to run as several copies: its sessions, queues and scheduled jobs do not live in one copy's memory, and two copies do not each send the same email or run the same job.
- The app's data proper is in a database of the plan (`postgres`, `mysql`, `mariadb`, `mongo`), not in the volume.

A shared volume is reached over the network and is slower for many small files, so do not share a volume the app runs its own code from. When in doubt leave it out: someone who needs more replicas can make the volume shared later from the service's Volumes tab, where the panel warns them first. Say in the pull request why the volume is safe to share.

**Secrets are made, not written.** No password, key or token appears in a template. Leave a database's password out and refer to it (`${my-app-db.password}`), or ask the form to make one (`"x-generate": "password"`), or call `ctx.randomPassword()`.

**Images come from the app's own project.** Use the image the project publishes, from a public registry, for the amd64 architecture at least. Images that need a sign-in to pull, or that someone repackaged, are not accepted.

**It is honest about what it needs.** `needs` in `meta.yaml` is roughly what the app uses once running. People choose servers by it.

**The words are plain.** `description` is a label of a few words without a full stop ("Publishing and newsletters"). `about` is one or two sentences. `notes` say what to do first after installing. No marketing, no emoji, and no names of other hosting panels.

**The app may be shared this way.** The app's licence allows running it, and `license` in `meta.yaml` names it.

## Changing an existing template

Keep the names of services, volumes and form fields as they are: panels that installed the template already have them. Say in the pull request what changes for someone who installed the old version.

## One template per pull request

It keeps reviews quick and lets a problem in one template not hold up another.

## Reporting a problem

Open an issue with the template's name, what you filled in, and what the panel said. If the problem is in the app itself, its own project is the place to report it.
