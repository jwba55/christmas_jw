$ErrorActionPreference = 'Stop'
$private = Join-Path (Split-Path $PSScriptRoot -Parent) 'private'
New-Item -ItemType Directory -Path $private -Force | Out-Null
$path = Join-Path $private 'invite-key.txt'
if (Test-Path -LiteralPath $path) { throw 'invite-key.txt already exists. No changes made.' }
$bytes = New-Object byte[] 15
$generator = [Security.Cryptography.RandomNumberGenerator]::Create()
try { $generator.GetBytes($bytes) } finally { $generator.Dispose() }
$key = [Convert]::ToBase64String($bytes).Replace('+','-').Replace('/','_')
[IO.File]::WriteAllText($path, $key)
Write-Output $path
