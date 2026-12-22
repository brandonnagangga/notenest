# NoteNest

**NoteNest** is a lightweight, offline-first, installable personal productivity workspace built with Next.js (App Router, static export), React, TypeScript, Tailwind CSS, and IndexedDB (Dexie.js).

It is designed to replace scattered desktop sticky notes with a calm, organized workspace for notes, checklists, saved links, code snippets, and daily tasks—with **zero backend servers, zero accounts, and zero cloud tracking**.

## Key Features

- **Organized Note Management**: Create, edit, duplicate, pin, archive, trash/restore, color-code, tag, drag-and-drop reorder, and organize notes into custom folders.
- **Six Note Types**: Plain text, rich text (lightweight formatting toolbar with strict DOMPurify sanitization), checklists, task lists, saved links, and code snippets.
- **Task Management**: Manage tasks with statuses (`To Do`, `In Progress`, `Completed`), priorities (`Low`, `Normal`, `High`, `Urgent`), due dates (`Today`, `Upcoming`, `Overdue`, `Completed`), subtask checklists, and both List and Kanban views.
- **Floating Desktop Mode**: Uses the Document Picture-in-Picture API on supported desktop browsers to open a compact floating panel synced with your workspace, with an in-app compact floating fallback on unsupported desktop browsers (automatically hidden on mobile).
- **Local-First IndexedDB Persistence**: Automatic debounced saving, schema versioning, persistent storage requests, storage usage estimates, and cross-tab synchronization via `BroadcastChannel`.
- **Share via Link (No Backend)**: Compresses a read-only snapshot of a single note into a URL fragment (`#share=...`) using `lz-string`. Recipients can read, copy, or import an independent copy with newly generated IDs. Oversized notes automatically offer Markdown/TXT file export instead.
- **Installable PWA & Offline Support**: Includes Web App Manifest, maskable icons, Apple touch icon, versioned Service Worker caching, offline fallback page, and non-intrusive update banner.
- **Backup & Restore**: Export your entire workspace as JSON or individual notes as Markdown/TXT. Import JSON backups with schema validation, preview summary, safe Merge (remaps colliding IDs), or explicitly confirmed Replace.
- **Dedicated Mobile & Desktop Layouts**: Collapsible desktop sidebar and compact toolbar; dedicated mobile bottom navigation bar, floating action button, bottom sheets, and full-screen note editor.
- **Fast Local Search & Quick Capture**: Global Command Palette (`Ctrl/Cmd + K`), New Note (`Ctrl/Cmd + N`), and Quick Capture (`Ctrl/Cmd + Shift + N`).

## Tech Stack

- **Framework**: Next.js 15 (App Router, `output: "export"`)
- **UI**: React 19, TypeScript, Tailwind CSS, Lucide React
- **Storage**: IndexedDB via Dexie.js
- **Security & Sharing**: DOMPurify (HTML sanitization), `lz-string` (URL fragment compression)
- **Testing**: Vitest, Testing Library, `fake-indexeddb`

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Production Static Build

```bash
npm install
npm run build
```

This generates the static production site in the `out/` directory.

## Testing Offline & PWA Locally

Service workers and PWA installation work best against the static production build served over `localhost` (a secure context):

```bash
npm run build
npx serve out -l 3000
```

Then open [http://localhost:3000](http://localhost:3000) in Chrome or Edge:
1. Load the app once so the Service Worker caches the shell and assets.
2. Open DevTools -> **Application** -> **Service Workers** to confirm `/sw.js` is active.
3. Toggle **Offline** in DevTools -> **Network** and reload the page to verify offline loading, note creation, and editing.

## Running Tests & Typechecking

```bash
npm run typecheck
npm test
```

## Deploying to Vercel

NoteNest is pre-configured with `output: "export"` and requires **no environment variables**.

1. Push this repository to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and import the `notenest` repository.
3. Keep the default Next.js settings (Build Command: `npm run build`, Output Directory: `out`).
4. Click **Deploy**.

## Privacy & Local Storage Notice

- All notes, tasks, folders, and settings are stored **locally in your browser's IndexedDB**.
- Data survives browser restarts, device reboots, and offline sessions, but does not sync across devices and can be lost if browser site data is cleared.
- Export regular JSON backups from **Settings -> Data Management**.
- Do not store passwords, private keys, or sensitive credentials in NoteNest.
