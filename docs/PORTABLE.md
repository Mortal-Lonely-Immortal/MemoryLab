# Portable Windows build

The portable distribution runs without Docker, Java, Python, Node.js, or WebView2.
It needs Windows 10/11 x64 and Microsoft Edge.

## Layout

```
MemoryLab/
├── MemoryLab.exe          WinForms launcher (starts/stops everything)
├── runtime/               jlink OpenJDK 17 runtime
├── backend/
│   └── memory-app.jar     Spring Boot, profile "portable", H2 file DB
├── docs/
│   ├── MemoryLabDocs.exe  PyInstaller onedir build
│   └── _internal/
├── nginx/
│   ├── nginx.exe
│   ├── conf/nginx.conf
│   ├── conf/mime.types
│   ├── logs/
│   └── temp/
├── app/                   p5/index.html + assets + vendor
├── data/
│   ├── db/                H2 memory.mv.db
│   ├── docs/              SQLite tutor.db + uploads
│   └── tmp/               JVM temp
├── stop.cmd
└── 使用说明.txt
```

Ports:

| Service | Port |
|---|---|
| Nginx / UI | 18082 |
| Spring Boot | 18081 |
| Flask docs | 15002 |

All bind to `127.0.0.1`.

## Update package

The launcher supports in-place updates from its `UPDATE 导入更新包（可拖拽）`
button, by dragging a zip onto the launcher window, or headlessly with
`MemoryLabNext10.exe --update <package.zip> --yes`.

Package layout (one root folder inside the zip; do not ship `data/`):

```
MemoryLab-Update-<version>/
├── VERSION.txt              first non-empty line is shown as target version
├── 更新说明-<version>.txt    optional notes; never copied into the install
├── 使用说明.txt             optional; copied into the install
├── app/                     full p5 runtime (index.html, CSS/JS, assets, vendor)
├── nginx/
│   └── conf/nginx.conf      gzip + static-asset cache config
└── backend/
    └── memory-app.jar       required by the validator (current jar is fine)
```

The launcher extracts to `data/updates/staging-*`, validates `VERSION.txt` +
`app/index.html` + `backend/memory-app.jar`, stops services, backs up every file
it will overwrite to `data/updates/backup-*`, copies the package tree over the
install (it never deletes files absent from the package and preserves `data/`),
then restarts. Zip entries must use forward slashes; build with Python
`zipfile` or .NET `ZipArchive` writing `/` separators. A byte-identical package
can be verified against the installed tree by comparing hashes of `app/` and
`backend/` before publishing.

Current package: `desktop/dist/MemoryLab-Update-1.0.22.zip` (~86.9 MB, 134 entries, SHA256 `C4580AA9F2AEE2790589B9F75325B630E385FC848369CB714DF4F8023740AFE8`; 1.0.22 reference-driven brain rework: deep cobalt wet-lacquer material with analytical blue-white wet highlights, ~65k-vertex dense worm gyri from domain-warped iso-ridge noise, anatomical massing (tapered frontal pole, temporal lobes, wider longitudinal fissure, larger foliated cerebellum), pure blue with no vessels/blood/meninges; six 24 fps streams and posters re-rendered at `?v=20261217c`; 1.0.21 marble chisel marks / spalls / dust and wet waterline + meniscus retained).

## Build

Prerequisites: Windows, JDK 17, Maven, Python 3.12, PowerShell 7, curl.

```powershell
# Backend
cd backend
mvn -DskipTests package
cd ..

# Docs
cd docs-service
python -m pip install -r requirements.txt pyinstaller
pyinstaller --noconfirm --clean --onedir --name MemoryLabDocs `
  --distpath ..\desktop\portable\docs `
  --workpath $env:TEMP\memorylab-docs `
  --specpath $env:TEMP\memorylab-docs `
  --exclude-module torch --exclude-module pandas --exclude-module scipy `
  --exclude-module sklearn --exclude-module matplotlib `
  --add-data "$PWD\deeptutor\skills\learn;deeptutor/skills/learn" `
  portable_entry.py
cd ..

# JRE
jlink --add-modules ALL-MODULE-PATH --strip-debug --no-header-files `
  --no-man-pages --compress=2 --output desktop\portable\runtime

# Nginx
curl.exe -L -o $env:TEMP\nginx.zip https://nginx.org/download/nginx-1.27.5.zip
Expand-Archive $env:TEMP\nginx.zip $env:TEMP\nginx -Force
Copy-Item $env:TEMP\nginx\nginx-1.27.5\* desktop\portable\nginx -Recurse

# App
Copy-Item p5\* desktop\portable\app -Recurse

# Launcher
csc /target:winexe /platform:x64 `
  /out:desktop\portable\MemoryLab.exe `
  /win32icon:desktop\build\icon.ico `
  desktop\win\PortableLauncher.cs
```

Then copy the runtime directories into a staging folder, add `使用说明.txt`
and `stop.cmd`, and zip. See `desktop/portable` after a build.

## Notes

- Launcher starts backend first, waits for `/api/v1/settings`, then docs
  (`/api/health`), then nginx (`/`).
- Closing the launcher calls `nginx -s stop` and terminates its own child
  processes.
- `-Djava.io.tmpdir` points inside `data/tmp` so Tomcat does not depend on a
  writable `%TEMP%`.
- The launcher opens Edge in `--app` mode. Edge is present on supported
  Windows versions; if it is missing, the default browser is used.
- The exe is unsigned. For public distribution, sign it with a trusted code
  signing certificate and timestamp it.
- `docs-service` uses PyMuPDF, which is AGPL-3.0. Keep the full source
  available and review AGPL obligations before commercial distribution.

