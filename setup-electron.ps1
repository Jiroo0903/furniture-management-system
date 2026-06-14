# ============================================
# Electron 二进制手动下载脚本
# 当 npm install 后 Electron 无法自动下载时运行此脚本
# ============================================
$electronPkg = Get-Content "$PSScriptRoot\node_modules\electron\package.json" | ConvertFrom-Json
$version = $electronPkg.version
$distDir = "$PSScriptRoot\node_modules\electron\dist"
$pathFile = "$PSScriptRoot\node_modules\electron\path.txt"

Write-Host "Electron version: $version"
Write-Host "Downloading from npmmirror..."

$url = "https://npmmirror.com/mirrors/electron/v$version/electron-v$version-win32-x64.zip"
$zipFile = "$env:TEMP\electron-v$version.zip"

Invoke-WebRequest -Uri $url -OutFile $zipFile -UseBasicParsing -TimeoutSec 300
Expand-Archive -Path $zipFile -DestinationPath $distDir -Force
Remove-Item $zipFile -Force

# Write path.txt without BOM and without trailing newline
$utf8NoBom = New-Object System.Text.UTF8Encoding $false
[System.IO.File]::WriteAllText($pathFile, "electron.exe", $utf8NoBom)

Write-Host "Electron binary installed successfully!"
npx electron --version
