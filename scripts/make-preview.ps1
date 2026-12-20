$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$private = Join-Path $root 'private'
$preview = Join-Path $private 'preview'
$assets = Join-Path $root 'src/main/resources/static'
$recipient = [IO.File]::ReadAllText((Join-Path $private 'recipient.json')) | ConvertFrom-Json
$letter = [IO.File]::ReadAllText((Join-Path $private 'letter.txt'))
if (-not $recipient.name -or -not $letter.Trim()) { throw 'Missing card data' }

New-Item -ItemType Directory -Force -Path $preview | Out-Null
Get-ChildItem -LiteralPath $assets | Copy-Item -Destination $preview -Recurse -Force
$script = "window.localRecipient = " + ($recipient | ConvertTo-Json -Compress) + ";`n" +
          "window.localPreviewLetter = " + ($letter | ConvertTo-Json -Compress) + ";"
[IO.File]::WriteAllText((Join-Path $preview 'js/preview.js'), $script)
$index = Join-Path $preview 'index.html'
$html = [IO.File]::ReadAllText($index).Replace('<script src="js/app.js"', '<script src="js/preview.js" defer></script><script src="js/app.js"')
[IO.File]::WriteAllText($index, $html)
Write-Output $index
