### Documentation Index

- ARCHITECTURE.md — overview and high-level component diagram
- SEQUENCES.md — data flow & sequence diagrams
- ERD.md — database entity-relationship diagram
- FOLDER_STRUCTURE.md — project layout

### Render PNGs for diagrams

We use mermaid-cli to export PNGs from the `.mmd` sources in `docs/diagrams`.

Commands:

```bash
# install CLI locally
npm i -D @mermaid-js/mermaid-cli

# render all diagrams
npm run diagrams:png
```

Output PNGs will be saved to `docs/diagrams/png/`.
