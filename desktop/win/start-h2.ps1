$base = Split-Path -Parent $MyInvocation.MyCommand.Path
$port = 19092
$listening = netstat -ano | Select-String ":$port\s" | Select-String "LISTENING"
if ($listening) { exit 0 }
$java = Join-Path $base "runtime\bin\java.exe"
$h2 = Join-Path $base "runtime\h2.jar"
$db = Join-Path $base "data\db"
Start-Process -FilePath $java -ArgumentList @('-cp', $h2, 'org.h2.tools.Server', '-tcp', '-tcpPort', "$port", '-baseDir', $db, '-ifNotExists') -WorkingDirectory $base -WindowStyle Hidden
