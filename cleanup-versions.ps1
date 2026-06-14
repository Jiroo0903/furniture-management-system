$dest = "\\192.168.1.240\斯米帝文件\9、成品类产品"
$ErrorActionPreference = "Stop"

Write-Output "=== 清理共享文件夹旧版本文件 ==="
Write-Output "目标: $dest"
Write-Output "规则: 同一文件夹内同文件只保留最高版本"
Write-Output ""

# Get all files, filter for versioned files
$allFiles = @(Get-ChildItem -LiteralPath $dest -Recurse -File)
$verFiles = @()

foreach ($f in $allFiles) {
    $n = $f.Name
    if ($n -like "v*_*") {
        # Extract version number
        $rest = $n.Substring(1)  # remove leading 'v'
        $underscoreIdx = $rest.IndexOf('_')
        if ($underscoreIdx -gt 0) {
            $verStr = $rest.Substring(0, $underscoreIdx)
            $baseName = $rest.Substring($underscoreIdx + 1)
            $ver = 0
            if ([int]::TryParse($verStr, [ref]$ver)) {
                $verFiles += @{
                    File = $f
                    Version = $ver
                    BaseName = $baseName
                    DirName = $f.DirectoryName
                    FullPath = $f.FullName
                }
            }
        }
    }
}

Write-Output "共找到 $($verFiles.Count) 个版本文件"

# Group by directory + base name
$groups = @{}
foreach ($item in $verFiles) {
    $key = $item.DirName + ":::" + $item.BaseName
    if (-not $groups.ContainsKey($key)) {
        $groups[$key] = @()
    }
    $groups[$key] += $item
}

Write-Output "共有 $($groups.Count) 个分组"

# Find groups with multiple versions and delete old ones
$deletedCount = 0
foreach ($key in $groups.Keys) {
    $items = @($groups[$key] | Sort-Object -Property Version -Descending)
    if ($items.Count -gt 1) {
        $keep = $items[0]
        Write-Output ""
        Write-Output "文件夹: $($keep.DirName)"
        Write-Output "  保留: v$($keep.Version) - $($keep.File.Name)"
        for ($i = 1; $i -lt $items.Count; $i++) {
            $old = $items[$i]
            Write-Output "  删除: v$($old.Version) - $($old.File.Name)"
            $old.File.Delete()
            $deletedCount++
        }
    }
}

Write-Output ""
Write-Output "=== 清理完成 ==="
Write-Output "删除了 $deletedCount 个旧版本文件"
$remaining = @(Get-ChildItem -LiteralPath $dest -Recurse -File)
Write-Output "剩余文件: $($remaining.Count) 个"
