#requires -Version 5.1
<#
.SYNOPSIS
  Install the MSI into a throwaway directory, verify shortcuts/registry, then
  uninstall and verify user data is preserved.
#>
param(
    [Parameter(Mandatory=$true)][string]$Msi,
    [string]$InstallDir = 'D:\learn\.os_update\msi-test-install',
    [switch]$KeepInstalled,
    [switch]$IncludeDeepTutor
)
$ErrorActionPreference = 'Stop'
$Msi = (Resolve-Path $Msi).Path
$logDir = 'D:\learn\.os_update'
if (-not (Test-Path $logDir)) { New-Item -ItemType Directory -Force -Path $logDir | Out-Null }
$installLog = Join-Path $logDir 'msi-install.log'
$uninstallLog = Join-Path $logDir 'msi-uninstall.log'
if (Test-Path $InstallDir) { Remove-Item -LiteralPath $InstallDir -Recurse -Force }

Write-Host "MSI: $Msi"
Write-Host "Target: $InstallDir"

# 1) Silent install
$p = Start-Process msiexec.exe -ArgumentList @('/i', "`"$Msi`"", '/qn', '/l*v', "`"$installLog`"", "INSTALLDIR=`"$InstallDir`"") -Wait -PassThru
Write-Host "install exit=$($p.ExitCode)"
if ($p.ExitCode -ne 0) {
    Write-Host "--- install log tail ---"
    Get-Content $installLog -Encoding UTF8 -Tail 25 -ErrorAction SilentlyContinue
    throw "MSI install failed with $($p.ExitCode)"
}

# 2) Verify installed files
if (-not (Test-Path $InstallDir)) { throw "Install dir not created: $InstallDir" }
$files = Get-ChildItem $InstallDir -Recurse -File
$sum = ($files | Measure-Object Length -Sum).Sum
Write-Host "installed files=$($files.Count) size=$([math]::Round($sum/1MB,1)) MB"
foreach ($rel in @('MemoryLabNext10.exe', 'MemoryLab.ico', 'app\index.html', 'backend\memory-app.jar', 'docs-next\MemoryLabDocs.exe', 'docs\umi-ocr\RapidOCR-json.exe', 'nginx\nginx.exe', 'runtime\bin\java.exe', 'VERSION.txt', 'INSTALL-README.txt', '说明-1.0.25.txt', 'LICENSE', 'NOTICE')) {
    $ok = Test-Path (Join-Path $InstallDir $rel)
    Write-Host ("  {0} {1}" -f $(if ($ok) { 'OK  ' } else { 'MISS' }), $rel)
    if (-not $ok) { throw "Missing installed file: $rel" }
}
if ($IncludeDeepTutor) {
    foreach ($rel in @('deep-tutor\start-deeptutor.cmd', 'deep-tutor\.venv\Scripts\python.exe', 'deep-tutor\python\python.exe', 'deep-tutor\node\node.exe')) {
        $ok = Test-Path (Join-Path $InstallDir $rel)
        Write-Host ("  {0} {1}" -f $(if ($ok) { 'OK  ' } else { 'MISS' }), $rel)
        if (-not $ok) { throw "Missing installed DeepTutor file: $rel" }
    }
}

# 3) Shortcuts
$sm = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Memory Lab'
$smLnk = Join-Path $sm 'Memory Lab.lnk'
$deskLnk = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Memory Lab.lnk'
Write-Host "Start menu shortcut: $(Test-Path $smLnk) ($smLnk)"
Write-Host "Desktop shortcut   : $(Test-Path $deskLnk) ($deskLnk)"
$shell = New-Object -ComObject WScript.Shell
foreach ($lnk in @($smLnk, $deskLnk)) {
    if (Test-Path $lnk) {
        $s = $shell.CreateShortcut($lnk)
        Write-Host "  target=$($s.TargetPath)"
        Write-Host "  workdir=$($s.WorkingDirectory)"
        Write-Host "  icon=$($s.IconLocation)"
    }
}

# 4) Registry
$reg = Get-ItemProperty 'HKCU:\Software\MemoryLab' -ErrorAction SilentlyContinue
if (-not $reg) { throw 'HKCU Software\MemoryLab missing' }
Write-Host "registry InstallDir=$($reg.InstallDir) Version=$($reg.Version) StartMenu=$($reg.StartMenuShortcut) Desktop=$($reg.DesktopShortcut)"
if ($reg.Version -ne '1.0.25') { throw "registry Version mismatch: $($reg.Version)" }
if ($reg.InstallDir.TrimEnd('\') -ne $InstallDir.TrimEnd('\')) { throw "registry InstallDir mismatch: $($reg.InstallDir)" }

# 5) Add/Remove Programs entry (per-user MSI is surfaced by the Installer provider
# rather than a plain HKCU\...\Uninstall key; Get-Package is the reliable check).
$pkg = Get-Package -ErrorAction SilentlyContinue | Where-Object { $_.Name -like 'Memory Lab*' } | Select-Object -First 1
if ($pkg) {
    Write-Host "Installed package: $($pkg.Name) | $($pkg.Version) | provider=$($pkg.ProviderName)"
} else {
    Write-Host 'Installed package: NOT FOUND'
}

# 6) Marker user data + uninstall
New-Item -ItemType Directory -Force -Path (Join-Path $InstallDir 'data') | Out-Null
Set-Content -LiteralPath (Join-Path $InstallDir 'data\user-marker.txt') -Value 'preserve-me' -Encoding UTF8
if ($KeepInstalled) {
    Write-Host 'KeepInstalled: skipping uninstall.'
    return
}
$u = Start-Process msiexec.exe -ArgumentList @('/x', "`"$Msi`"", '/qn', '/l*v', "`"$uninstallLog`"") -Wait -PassThru
Write-Host "uninstall exit=$($u.ExitCode)"
if ($u.ExitCode -ne 0) {
    Write-Host "--- uninstall log tail ---"
    Get-Content $uninstallLog -Encoding UTF8 -Tail 25 -ErrorAction SilentlyContinue
    throw "MSI uninstall failed with $($u.ExitCode)"
}

# 7) Post-uninstall checks
Write-Host "Start menu folder after uninstall: $(Test-Path $sm) (expect False)"
Write-Host "Desktop shortcut after uninstall : $(Test-Path $deskLnk) (expect False)"
$regAfter = Get-ItemProperty 'HKCU:\Software\MemoryLab' -ErrorAction SilentlyContinue
Write-Host "HKCU Software\MemoryLab after uninstall: $(if ($regAfter) { 'still present' } else { 'removed' })"
$marker = Join-Path $InstallDir 'data\user-marker.txt'
Write-Host "user data marker after uninstall : $(Test-Path $marker) (expect True)"
$remaining = Get-ChildItem $InstallDir -Recurse -File -ErrorAction SilentlyContinue
Write-Host "remaining files after uninstall  : $($remaining.Count)"
$remaining | Select-Object -First 10 | ForEach-Object { $_.FullName.Replace($InstallDir + '\', '') }
if (-not (Test-Path $marker)) { throw 'DATA PRESERVATION FAILED' }
if (Test-Path $smLnk) { throw 'Start menu shortcut was not removed' }
if (Test-Path $deskLnk) { throw 'Desktop shortcut was not removed' }
if ($regAfter) { throw 'HKCU app registry key was not removed' }
Write-Host 'ALL CHECKS PASSED'
