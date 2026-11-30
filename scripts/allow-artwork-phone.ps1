# Run this file yourself; Windows will ask for administrator approval if needed.
$ErrorActionPreference = 'Stop'
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Start-Process powershell.exe -Verb RunAs -WindowStyle Hidden -ArgumentList ('-NoProfile -ExecutionPolicy Bypass -File "' + $PSCommandPath + '"')
    exit
}
$adapter = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.HardwareInterface } | Select-Object -First 1
if (-not $adapter) { throw 'No physical Wi-Fi/Ethernet connection.' }
$nodePath = (Get-Command node.exe).Source
$name = 'Cultural Trace HTTPS 3000'
$existing = Get-NetFirewallRule -DisplayName $name -ErrorAction SilentlyContinue
if ($existing) {
    $existing | Set-NetFirewallRule -Enabled True -Profile Any -InterfaceAlias $adapter.InterfaceAlias
} else {
    New-NetFirewallRule -DisplayName $name -Direction Inbound -Action Allow -Protocol TCP -LocalPort 3000 -RemoteAddress LocalSubnet -Program $nodePath -Profile Any -InterfaceAlias $adapter.InterfaceAlias
}
