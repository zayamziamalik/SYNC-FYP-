# Frontend Workspace

The frontend app is inside `syncfrontend/`.

## Run

```bash
cd syncfrontend
npm install
npm run dev -- --port 3000
```

## Build

```bash
cd syncfrontend
npm run build
```

## Env

Set API base URL in `syncfrontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:8000
```

For complete frontend docs, see `syncfrontend/README.md`.
