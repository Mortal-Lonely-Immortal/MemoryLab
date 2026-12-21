#requires -Version 5.1
<#
.SYNOPSIS
  Build a one-click Memory Lab MSI installer (WiX 3.14).

.DESCRIPTION
  Stages the current portable application (without user data), harvests files
  with heat, compiles the WiX source and links a single embedded-cab MSI.

  Per-user install: default destination is %LocalAppData%\Programs\MemoryLab.
  No admin rights, no system DLLs, no machine-wide registry writes.

.PARAMETER IncludeDeepTutor
  Also package the DeepTutor v1.7.3 workbench (~1 GB, 43k+ files). Off by default:
  the core installer is much smaller and DeepTutor remains optional in the launcher.

.PARAMETER WixTools
  Directory containing candle.exe / light.exe / heat.exe / WixUIExtension.dll.
#>
param(
    [string]$PortableDir = (Join-Path $PSScriptRoot '..\desktop\dist\MemoryLab-1.0.15-win64'),
    [string]$WixTools = '',
    [string]$OutputMsi = '',
    [string]$BuildDir = '',
    [switch]$IncludeDeepTutor,
    [switch]$KeepStaging
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$PortableDir = (Resolve-Path $PortableDir).Path
$build = if ($BuildDir) { [System.IO.Path]::GetFullPath($BuildDir) } else { Join-Path $PSScriptRoot 'build' }
$payload = Join-Path $build 'payload'
$deepPayload = Join-Path $build 'payload-deeptutor'
$stagingLog = Join-Path $build 'staging.log'

function Find-WixTools {
    param([string]$Hint)
    $candidates = @()
    if ($Hint) { $candidates += $Hint }
    if ($env:WIX_TOOLS) { $candidates += $env:WIX_TOOLS }
    $candidates += (Join-Path $root '..\.os_update\wix314\nuget\pkg\tools')
    $candidates += 'D:\learn\.os_update\wix314\nuget\pkg\tools'
    foreach ($c in $candidates) {
        if ($c -and (Test-Path (Join-Path $c 'candle.exe'))) { return (Resolve-Path $c).Path }
    }
    throw "WiX 3 tools not found. Download WiX 3.14.1 (e.g. NuGet package 'WiX' 3.14.1), extract it, and pass -WixTools <dir containing candle.exe>."
}

function Copy-Tree {
    param([string]$Source, [string]$Destination, [string[]]$ExcludeDirs = @())
    if (-not (Test-Path $Source)) { throw "Missing source: $Source" }
    New-Item -ItemType Directory -Force -Path $Destination | Out-Null
    $robocopyArgs = @($Source, $Destination, '/E', '/NFL', '/NDL', '/NJH', '/NJS', '/NP', '/R:2', '/W:2')
    if ($ExcludeDirs.Count -gt 0) { $robocopyArgs += '/XD'; $robocopyArgs += $ExcludeDirs }
    & robocopy @robocopyArgs | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "robocopy failed ($LASTEXITCODE) copying $Source" }
}

function Write-Utf8NoBom {
    param([string]$Path, [string]$Text)
    [System.IO.File]::WriteAllText($Path, $Text, (New-Object System.Text.UTF8Encoding($false)))
}

$WixTools = Find-WixTools $WixTools
$candle = Join-Path $WixTools 'candle.exe'
$light = Join-Path $WixTools 'light.exe'
$heat = Join-Path $WixTools 'heat.exe'
$uiExt = Join-Path $WixTools 'WixUIExtension.dll'
foreach ($tool in @($candle, $light, $heat, $uiExt)) {
    if (-not (Test-Path $tool)) { throw "Missing WiX tool: $tool" }
}

if (-not $OutputMsi) {
    $name = if ($IncludeDeepTutor) { 'MemoryLab-1.0.23-win64.msi' } else { 'MemoryLab-1.0.23-win64-core.msi' }
    $OutputMsi = Join-Path $root "desktop\dist\$name"
}
$OutputMsi = [System.IO.Path]::GetFullPath($OutputMsi)
$outDir = Split-Path -Parent $OutputMsi
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

Write-Host "== Memory Lab MSI build =="
Write-Host "Portable : $PortableDir"
Write-Host "WiX      : $WixTools"
Write-Host "Output   : $OutputMsi"
Write-Host "DeepTutor: $([bool]$IncludeDeepTutor)"

# Fresh staging. Only generated files live under installer\build.
if (Test-Path $build) { Remove-Item -LiteralPath $build -Recurse -Force }
New-Item -ItemType Directory -Force -Path $payload, $deepPayload | Out-Null

# Core runtime: no user data, no old launchers/backups, no PyInstaller temp folders.
$coreDirs = @('app', 'runtime', 'exam-ai')
foreach ($d in $coreDirs) { Copy-Tree (Join-Path $PortableDir $d) (Join-Path $payload $d) }

Copy-Tree (Join-Path $PortableDir 'backend') (Join-Path $payload 'backend')
# Keep only the current jar; drop .bak-before-* backups.
Get-ChildItem (Join-Path $payload 'backend') -File | Where-Object { $_.Name -ne 'memory-app.jar' } | Remove-Item -Force

Copy-Tree (Join-Path $PortableDir 'docs-next') (Join-Path $payload 'docs-next') @('tmp*')
Copy-Tree (Join-Path $PortableDir 'docs\umi-ocr') (Join-Path $payload 'docs\umi-ocr')

Copy-Tree (Join-Path $PortableDir 'nginx') (Join-Path $payload 'nginx') @('logs', 'temp')
New-Item -ItemType Directory -Force -Path (Join-Path $payload 'nginx\logs'), (Join-Path $payload 'nginx\temp') | Out-Null

# Curated root files (current launcher + docs/notices; no old exes or portable.log).
$rootFiles = @(
    'MemoryLabNext10.exe', 'MemoryLab.ico', 'LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md',
    'VERSION.txt', '新手使用手册.docx', '新手使用手册.pdf', '说明-1.0.23.txt'
)
foreach ($f in $rootFiles) {
    $src = Join-Path $PortableDir $f
    if (Test-Path $src) { Copy-Item -LiteralPath $src -Destination (Join-Path $payload $f) -Force }
    else { Write-Warning "portable file not found: $f" }
}

$installNote = @'
Memory Lab 记忆实验室 · 安装版说明
=================================

启动
----
安装完成后，双击桌面或开始菜单中的 “Memory Lab” 启动。
启动器会启动本地后端、文档/OCR 服务、AI 出题服务（exam-ai）与网页服务，随后打开 Edge 应用窗口；
首次启动约 10–40 秒。关闭启动器会一并停止这些本地服务并释放端口（含 18083）。

默认安装位置
------------
%LocalAppData%\Programs\MemoryLab
（按当前用户安装，不需要管理员权限；可在安装向导中改到其他可写目录。）

数据
----
data\sqlite   记忆后端 SQLite
data\docs     文档数据库与上传文件
data\exam-ai  AI 出题日志与生成记录
data\deeptutor DeepTutor 工作区（如安装）
升级/重装不会覆盖 data；卸载默认保留 data（重要数据请自行备份）。
备份时复制整个 data 目录即可。

AI 配置
-------
打开 CONFIG 设置，填写 OpenAI 兼容接口的 API Key / Base URL / Model。
未配置 Key 时，文档提取、阅读、卡片和复习仍然可用，只是不会调用 LLM 翻译/答疑。
AI 出题（exam-ai）读取同一套模型配置，不需要单独填写 Key。

AI 出题（exam-ai）
-----------------
启动器会自动启动 exam-ai（只监听 127.0.0.1:18083），无需手动运行 start-exam-ai.cmd。
如果 18083 被其他程序占用，启动器会提示“AI 出题不可用”，其他功能仍可使用；
日志位于 data\exam-ai\exam-ai.log。

DeepTutor
---------
如安装时包含 DeepTutor，启动器会在检测到 deep-tutor\.venv\Scripts\deeptutor.exe 时自动启动；
不需要时可在“设置 → 应用”中卸载或手动删除该目录。

卸载
----
Windows 设置 → 应用 → 已安装的应用 → Memory Lab → 卸载。
卸载会移除程序文件、开始菜单/桌面快捷方式和应用注册表项；默认保留 data 目录。
如要彻底清除，卸载后手动删除安装目录中的 data 文件夹。

SmartScreen / 数字签名
-----------------------
本安装包暂未做代码签名。若 SmartScreen 提示未知发布者，请核对下载来源与 SHA256，
或点击“更多信息 → 仍要运行”。

常见问题
--------
- 启动失败：查看安装目录下 data\ 的写权限，以及 nginx\logs\error.log；
  确认 18082 / 18081 / 15002 / 18083 未被其他程序占用。
- AI 出题不可用：查看 data\exam-ai\exam-ai.log，确认 18083 未被占用后重启 Memory Lab。
- 不要同时启动两个 Memory Lab 实例。
- 项目主页与完整文档：https://github.com/Mortal-Lonely-Immortal/MemoryLab
'@
Write-Utf8NoBom (Join-Path $payload 'INSTALL-README.txt') (($installNote -replace "`r`n", "`n") + "`n")

if ($IncludeDeepTutor) {
    Write-Host "-- staging DeepTutor (this can take a minute) --"
    $dt = Join-Path $PortableDir 'deep-tutor'
    $dtDirs = @('.venv', 'node', 'python', 'certs', 'truststore_bootstrap')
    foreach ($d in $dtDirs) { Copy-Tree (Join-Path $dt $d) (Join-Path $deepPayload $d) }
    $dtFiles = @('start-deeptutor.cmd', 'stop-deeptutor.cmd', 'clean-stale-launcher.ps1', 'setup.json')
    foreach ($f in $dtFiles) {
        $src = Join-Path $dt $f
        if (Test-Path $src) { Copy-Item -LiteralPath $src -Destination (Join-Path $deepPayload $f) -Force }
    }
}

# Harvest files. -ke keeps empty directories (nginx logs/temp).
$heatArgs = @('dir', $payload, '-nologo', '-cg', 'CoreFiles', '-dr', 'INSTALLDIR', '-var', 'var.CoreSource', '-gg', '-srd', '-sreg', '-ke', '-platform', 'x64', '-out', (Join-Path $build 'CoreFiles.wxs'))
& $heat @heatArgs | Out-Null
if ($LASTEXITCODE -ne 0) { throw "heat core failed ($LASTEXITCODE)" }

$deepWxs = $null
if ($IncludeDeepTutor) {
    $deepWxs = Join-Path $build 'DeepTutorFiles.wxs'
    $deepHeatArgs = @('dir', $deepPayload, '-nologo', '-cg', 'DeepTutorFiles', '-dr', 'DeepTutorDir', '-var', 'var.DeepTutorSource', '-gg', '-srd', '-sreg', '-ke', '-platform', 'x64', '-out', $deepWxs)
    & $heat @deepHeatArgs | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "heat DeepTutor failed ($LASTEXITCODE)" }
}

# Compile + link.
$includeFlag = if ($IncludeDeepTutor) { '1' } else { '0' }
$compileInputs = @((Join-Path $PSScriptRoot 'MemoryLab.wxs'), (Join-Path $build 'CoreFiles.wxs'))
if ($deepWxs) { $compileInputs += $deepWxs }
# WiX uses %TEMP% for intermediate files; redirect it so a locked/denied system temp
# (or antivirus holding a temp path) cannot break light.exe.
$wixTemp = Join-Path $build 'wix-temp'
New-Item -ItemType Directory -Force -Path $wixTemp | Out-Null
$env:TEMP = $wixTemp
$env:TMP = $wixTemp

$candleArgs = @('-nologo', '-arch', 'x64', "-dInstallerDir=$PSScriptRoot", "-dIncludeDeepTutor=$includeFlag", "-dCoreSource=$payload", "-dDeepTutorSource=$deepPayload", '-ext', $uiExt, '-out', ($build + '\')) + $compileInputs
Write-Host "-- candle --"
& $candle @candleArgs 2>&1 | Tee-Object -FilePath (Join-Path $build 'candle.log') | Select-Object -Last 8
if ($LASTEXITCODE -ne 0) { throw "candle failed ($LASTEXITCODE); see installer\build\candle.log" }

$wixobjs = @((Join-Path $build 'MemoryLab.wixobj'), (Join-Path $build 'CoreFiles.wixobj'))
if ($IncludeDeepTutor) { $wixobjs += (Join-Path $build 'DeepTutorFiles.wixobj') }
$lightArgs = @('-nologo', '-ext', $uiExt, '-cultures:zh-cn', '-loc', (Join-Path $PSScriptRoot 'WixUI_zh-cn.wxl'), '-sval', '-out', $OutputMsi, '-b', $PSScriptRoot, '-b', $payload) + $wixobjs
if ($IncludeDeepTutor) { $lightArgs += @('-b', $deepPayload) }
Write-Host "-- light (compressing; this may take several minutes) --"
& $light @lightArgs 2>&1 | Tee-Object -FilePath (Join-Path $build 'light.log') | Select-Object -Last 12
if ($LASTEXITCODE -ne 0) { throw "light failed ($LASTEXITCODE); see installer\build\light.log" }

if (-not (Test-Path $OutputMsi)) { throw "MSI was not produced: $OutputMsi" }
$msi = Get-Item $OutputMsi
$hash = (Get-FileHash -LiteralPath $OutputMsi -Algorithm SHA256).Hash
Write-Host ""
Write-Host "BUILT: $($msi.FullName)"
Write-Host "SIZE : $([math]::Round($msi.Length / 1MB, 1)) MB"
Write-Host "SHA256: $hash"
if (-not $KeepStaging) {
    # Keep WXS/logs for inspection, drop the large staged payload.
    foreach ($d in @($payload, $deepPayload)) { if (Test-Path $d) { Remove-Item -LiteralPath $d -Recurse -Force } }
}
