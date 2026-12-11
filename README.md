# DevVault

**Your offline developer notebook.**

DevVault is a local-first knowledge base for developers — notes, code snippets, and journals that live entirely in your browser, with no account, no server, and no internet dependency. Built as a installable PWA with full-text search, a visual knowledge graph, and wiki-style linking between notes.

## Features

- **Notes, Snippets & Journals** — one unified document type for everything you want to capture
- **Tags & Tag Management** — organize and bulk-manage tags across your vault
- **Wiki Links, Backlinks & Related Notes** — connect ideas the way Obsidian/Roam do
- **Knowledge Graph** — an interactive visual map of your notes and how they connect, with stats
- **Full-Text Search** — instant search powered by FlexSearch
- **Saved Views** — save and reuse search queries
- **Command Palette** (`Ctrl+K`) — keyboard-first navigation and actions
- **Templates** — reusable note templates with `{{date}}`, `{{time}}`, `{{project}}` placeholders
- **Trash / Archive** — soft delete, restore, and permanent delete
- **Version History** — snapshot and restore past versions of any document
- **Attachments** — attach images and PDFs, with ZIP backup/restore
- **Offline-First PWA** — fully installable, works with no internet connection
- **Keyboard Shortcuts** — navigate and act without touching the mouse
- **Backup & Export** — Markdown export, plus full JSON/ZIP backup and restore

## Tech Stack

- **Framework**: React 19 + TypeScript
- **Build Tool**: Vite 7 + `vite-plugin-pwa`
- **State**: Zustand
- **Storage**: LocalForage (IndexedDB) — 100% client-side, no backend
- **Search**: FlexSearch
- **Knowledge Graph**: vis-network / vis-data
- **Markdown**: react-markdown + react-syntax-highlighter
- **Styling**: Tailwind CSS
- **Backup/Export**: JSZip

## Installation

```bash
git clone https://github.com/Amir-Khan11/devvault.git
cd devvault
npm install
npm run dev
```

The app will be available at `http://localhost:3000`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build locally |

## Project Structure

```
src/
  components/   DocumentList, EditorPane, KnowledgeGraph, CommandPalette,
                TagManager, VersionHistory, AttachmentUploader, SettingsView, etc.
  hooks/        useDocuments, useSearch, useVersions, useAttachments,
                useSavedSearches, useKeyboardShortcuts, useGraphStats, etc.
  contexts/     ToastContext
  db.ts         LocalForage-backed data layer (documents, templates, versions)
  types/        Shared TypeScript types
```

## Privacy

DevVault stores everything locally in your browser via IndexedDB. No data is ever sent to a server — your notes never leave your device unless you explicitly export or back them up.

## License

MIT, see [LICENSE](LICENSE).
