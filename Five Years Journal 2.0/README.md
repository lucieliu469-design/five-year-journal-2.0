# Five Years Journal

A completely offline personal journaling web application for the years 2026–2030.

## Quick Start

Double-click `index.html` to open in any modern browser. That's it.

## Features

- **Diary Editor** — Rich text editing with weather, mood, and title fields
- **Year Calendar** — Visual overview of all entries across 2026–2030
- **Month Calendar** — Traditional calendar view with entry indicators
- **Five-Year Comparison** — View entries from the same date across all five years
- **Proust Questionnaire** — 35 questions with independent yearly answers
- **Compare Mode** — Side-by-side comparison of questionnaire answers across years
- **Attachments** — Images, videos, audio, and PDFs stored as Blobs in IndexedDB
- **Search** — Full-text search across all diary entries
- **Export/Import** — JSON backup and restore
- **Dark Mode** — Toggle between light and dark themes
- **Keyboard Shortcuts** — Fast navigation and entry creation
- **Auto Save** — Diary entries save automatically every 60 seconds
- **Offline First** — No internet, server, or installation required

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `D` | Dashboard |
| `C` | Year Calendar |
| `P` | Proust Q&A |
| `F` | Search |
| `S` | Settings |
| `N` | New Entry |
| `Esc` | Close Modal |

## Storage

All data is stored locally in IndexedDB. No data is ever sent over the network.

Database: `FiveYearsJournalDB`

## Dependencies

The application uses CDN-hosted libraries for rich text editing and date handling:

- **Quill.js** — Rich text editor (v1.3.6)
- **Day.js** — Date utility library (v1)

For completely offline use without any CDN dependency:
1. Download Quill.js and its CSS
2. Download Day.js
3. Update the `<script>` and `<link>` tags in `index.html` to point to local files

## File Structure

```
├── index.html       — Application entry point
├── style.css        — All styles (light + dark themes)
├── app.js           — Application controller, navigation, keyboard shortcuts
├── db.js            — IndexedDB operations (CRUD, export/import)
├── components.js    — UI rendering for all views
├── assets/          — Asset directory
└── README.md        — This file
```

## Browser Support

Any modern browser with IndexedDB support:
- Chrome 80+
- Firefox 80+
- Safari 14+
- Edge 80+

## License

MIT
