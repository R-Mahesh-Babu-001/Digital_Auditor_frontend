# Digital Audit Copilot — Frontend

React 19 + TypeScript + Vite frontend for Digital Audit Copilot.

## Requirements

- Node.js 20+ and npm

## Environment Configuration

The Vite dev server (`vite.config.ts`) proxies `/api` and `/health` requests to `http://127.0.0.1:8000` by default. See `.env.example` if overriding the proxy target.

## Development Server

```bash
cd digital-audit-frontend
npm install
npm run dev
```

The app runs at `http://localhost:5173`.

## Build & Lint

```bash
cd digital-audit-frontend
npm run lint
npm run build
```
