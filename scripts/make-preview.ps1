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
# Browsers prevent file:// images from being read back from a canvas.
# Keep the local export assets out of the HTML and the production build.
$art = @{}
foreach ($name in 'village.png','village-mobile.png','mail-cat.png','mail.svg','heart.svg') {
    $mime = if ($name.EndsWith('.svg')) { 'image/svg+xml' } else { 'image/png' }
    $data = [IO.File]::ReadAllBytes((Join-Path $assets "img/$name"))
    $art[$name] = "data:$mime;base64," + [Convert]::ToBase64String($data)
}
[IO.File]::WriteAllText((Join-Path $preview 'img/preview-art.js'), 'window.previewArt = ' + ($art | ConvertTo-Json -Compress) + ';')
$index = Join-Path $preview 'index.html'
$html = [IO.File]::ReadAllText($index).Replace('<script src="js/app.js"', '<script src="js/preview.js" defer></script><script src="js/app.js"')
$html = $html.Replace('<script src="js/postcard.js"', '<script src="img/preview-art.js" defer></script><script src="js/postcard.js"')
[IO.File]::WriteAllText($index, $html)
Write-Output $index
