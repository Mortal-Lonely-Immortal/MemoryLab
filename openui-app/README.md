# MemoryLab · OpenUI Runtime

This directory is the OpenUI runtime replacement for the old P5 static page.

## What runs

- React 19 + Vite + `@openuidev/react-ui` / `@openuidev/react-lang`.
- Shell, navigation, theme, and page state are React.
- REVIEW, CARDS, STATS, LAB, CONFIG, and AI Tutor are migrated.
- AI Tutor answers are rendered through `Renderer` + `openuiChatLibrary`.
- The complete previous P5 app is preserved at `/legacy/index.html` and linked
  from the new navigation as `CLASSIC 经典界面`.

## API wiring

Vite dev server and Nginx both use the existing endpoints:

- `/api/v1/*` → Spring Boot `18081`
- `/api/*` → docs service `15002`
- `/uploads/*`, `/static/uploads/*` → docs service

No backend data was migrated or rewritten.

## Develop

```powershell
cd D:\learn\memory-app\openui-app
npm run dev -- --host 127.0.0.1 --port 5174
```

## Build and deploy

```powershell
cd D:\learn\memory-app\openui-app
npm run build

$base = 'D:\learn\memory-app\desktop\dist\MemoryLab-1.0.15-win64'
# First deployment only: preserve the old app as /legacy.
if (-not (Test-Path "$base\app\legacy")) {
  Copy-Item "$base\app\*" "$base\app\legacy" -Recurse -Force
}
Copy-Item "dist\*" "$base\app" -Recurse -Force
```

When copying assets, copy the contents of `dist\assets\*` into
`app\assets`, not the directory itself, to avoid `app\assets\assets`.

## Rollback

The pre-migration snapshot is outside the repo:

`D:\learn\memory-app\backups\p5-before-openui-20261208-2124`

There is also a local Git tag: `pre-openui-20261208-2124`.

To roll back only the packaged frontend, close MemoryLab and restore the
snapshot's `app` directory over `MemoryLab-1.0.15-win64\app`.

## Known migration boundaries

- The OpenUI app currently covers the primary interaction surfaces listed
  above. Study, Library, Plan, document imports, card editing, and the full
  stats visualizations remain available in the CLASSIC app.
- The AI Tutor uses the OpenUI renderer but keeps the existing HTTP transport;
  it is not using OpenUI's `AgentInterface` thread storage.
- `?demo=1` is a dev-only Renderer smoke-test and is disabled in production.
