# Kastella

![](assets/kastella_256.png)

Kastella is my personal note app. Built on TypeScript, React, Electron, and Vite. This app was named after [Zettelkasten](https://en.wikipedia.org/wiki/Zettelkasten) and [Castella](https://en.wikipedia.org/wiki/Castella) (カステラ; a Japanese confectionery).

Kastella is still unstable and incomplete, however, I'll maintain this as long as I continue to use this app.

## Features

- Tree structured.
- Privacy. Runs locally and minimal internet access.
- Cross-platform.
- WYSIWYG. Drag and drop image or text files to embed them.
- Automatically saved, and each note is automatically timestamped.
- Scalability.
- Tags.
- Excalidraw integration.

## Build

```
$ git clone https://github.com/k0michi/kastella
$ cd kastella
$ yarn install
$ yarn package:stable
```

## Development

`yarn start`, `yarn package` and `yarn make` produce **Kastella Dev**, a separate app with its own notes and settings. Use `yarn package:stable` or `yarn make:stable` to build the stable version.

## Release

Versions follow [Semantic Versioning](https://semver.org/), and tags have no `v` prefix. Set `version` in `package.json`, commit it to `main`, and push a tag with the same name:

```
$ git tag 1.2.3
$ git push origin 1.2.3
```

GitHub Actions then builds the stable version and publishes it as a GitHub release.

## License

MIT