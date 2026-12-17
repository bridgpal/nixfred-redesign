# nixfred redesign

A static redesign of [nixfred.com](https://nixfred.com/), the portfolio of Fred Nix. It puts his AI projects and open source work first. The full catalog of his 83 live sites has its own page at `/sites/`.

Live: https://nixfred-redesign.netlify.app

## Build

No dependencies. Node 18 or newer.

```sh
node tools/build.mjs
```

The build fills `src/index.html` and `src/sites.html` from `assets/sites.json`, a copy of Fred's site registry, and writes `index.html` and `sites/index.html`. To refresh the registry:

```sh
curl -sL https://nixfred.com/sites.json -o assets/sites.json
```

## Layout

- `src/`: page templates. `src/brand/` holds the HTML used to render the share image and icons.
- `tools/build.mjs`: the build script.
- `site.css`: the one stylesheet.
- `assets/`: screenshots, icons, the share image and the registry.
- `_headers`: Netlify headers. The draft is marked `noindex`.

## Deploy

Netlify site `nixfred-redesign`. Publish the repo root after a build.

```sh
netlify deploy --prod --dir . --site nixfred-redesign
```

Facts, numbers and quotes on the page come from Fred's own sites, his site registry and GitHub. Nothing is invented.
