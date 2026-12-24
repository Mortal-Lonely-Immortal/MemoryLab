param([switch]$OpenOnly, [switch]$ForceOpen)
$ErrorActionPreference = 'SilentlyContinue'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$data = Join-Path $root 'data'
if (-not (Test-Path -LiteralPath $data)) { New-Item -ItemType Directory -Path $data -Force | Out-Null }
$log = Join-Path $data 'open-memorylab.log'

function Log([string]$message) {
    try { Add-Content -LiteralPath $log -Value ("[{0}] {1}" -f (Get-Date -Format 'HH:mm:ss'), $message) -Encoding UTF8 } catch { }
}

$url = 'http://127.0.0.1:18082/'

function Test-PortUp {
    try {
        $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2
        return ($response.StatusCode -eq 200)
    } catch {
        return $false
    }
}

function Test-ApiReady {
    try {
        $response = Invoke-WebRequest -Uri ($url + 'api/v1/settings') -UseBasicParsing -TimeoutSec 2
        return ($response.StatusCode -eq 200)
    } catch {
        return $false
    }
}

Log ("launch OpenOnly={0} ForceOpen={1}" -f $OpenOnly, $ForceOpen)

$freshStart = $false
if (-not $OpenOnly) {
    $launcher = @(Get-Process MemoryLabNext10 -ErrorAction SilentlyContinue)
    if ($launcher.Count -eq 0) {
        $freshStart = $true
        Log 'starting launcher'
        Start-Process -FilePath (Join-Path $root 'MemoryLabNext10.exe') -ArgumentList '--no-open' -WorkingDirectory $root
    } else {
        Log ("launcher already running pid={0}" -f $launcher[0].Id)
    }

    $deadline = (Get-Date).AddSeconds(110)
    # The static page can answer while the backend is still starting; wait for
    # the real API (/api/v1/settings) and two consecutive healthy checks, so the
    # first page load does not show "请求失败".
    while (-not (Test-PortUp) -and (Get-Date) -lt $deadline) {
        Start-Sleep -Milliseconds 500
    }
    $apiOk = $false
    while ((Get-Date) -lt $deadline) {
        if ((Test-PortUp) -and (Test-ApiReady)) {
            Start-Sleep -Milliseconds 800
            if ((Test-PortUp) -and (Test-ApiReady)) {
                $apiOk = $true
                break
            }
        }
        Start-Sleep -Milliseconds 500
    }
    if (-not $apiOk) {
        Log 'services/API did not become ready'
        exit 1
    }
    Log 'services and API ready'
    # Give the launcher's own auto-open a moment; if it worked we skip below.
    Start-Sleep -Seconds 2
}

if (-not $ForceOpen -and -not $freshStart) {
    $existing = Get-Process msedge -ErrorAction SilentlyContinue |
        Where-Object { $_.MainWindowTitle -match '记忆实验室|Memory Lab|127\.0\.0\.1' } |
        Select-Object -First 1
    if ($existing) {
        Log ("app window already open pid={0} title={1}" -f $existing.Id, $existing.MainWindowTitle)
        exit 0
    }
}

$candidates = @(
    (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'),
    (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe')
)
$edge = $candidates | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1

try {
    if ($edge) {
        $p = Start-Process -FilePath $edge -ArgumentList '--app=http://127.0.0.1:18082', '--window-size=1440,1000' -PassThru
        Log ("opened Edge app pid={0}" -f $p.Id)
    } else {
        Start-Process -FilePath $url
        Log 'opened default browser url'
    }
} catch {
    Log ("open failed: {0}" -f $_.Exception.Message)
    try {
        Start-Process -FilePath $url
        Log 'opened url fallback'
    } catch {
        Log ("fallback failed: {0}" -f $_.Exception.Message)
        exit 1
    }
}
exit 0
