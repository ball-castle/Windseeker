# Run after the Vite build. Use portable slash-separated entry names in both archives.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = Split-Path -Parent $PSScriptRoot
$release = Join-Path $root 'release'
$dist = Join-Path $root 'dist'

function New-WindseekerArchive {
    param([string] $Name, [string] $Base, [System.IO.FileInfo[]] $Files)
    $zip = Join-Path $release $Name
    $output = [System.IO.File]::Open($zip, [System.IO.FileMode]::Create)
    try {
        $archive = [System.IO.Compression.ZipArchive]::new($output, [System.IO.Compression.ZipArchiveMode]::Create, $false, [Text.Encoding]::UTF8)
        try {
            foreach ($file in $Files) {
                $relative = [IO.Path]::GetRelativePath($Base, $file.FullName).Replace('\','/')
                if ($relative.StartsWith('..') -or $relative.StartsWith('/')) { throw "Outside export folder $relative" }
                [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $file.FullName, $relative) | Out-Null
            }
        } finally {
            $archive.Dispose()
        }
    } finally {
        $output.Dispose()
    }

    $read = [System.IO.Compression.ZipFile]::OpenRead($zip)
    try {
        if ($read.Entries.Count -ne $Files.Count) { throw "Wrong number of files in $Name" }
        foreach ($entry in $read.Entries) {
            $stream = $entry.Open()
            try {
                $hash = (Get-FileHash -InputStream $stream -Algorithm SHA256).Hash
                $original = (Get-FileHash -LiteralPath (Join-Path $Base $entry.FullName) -Algorithm SHA256).Hash
                if ($hash -ne $original) { throw "Failed verification for $($entry.FullName)" }
            } finally {
                $stream.Dispose()
            }
        }
        Write-Output "Verified $Name ($($Files.Count) files)"
    } finally {
        $read.Dispose()
    }
}
if (!(Test-Path -LiteralPath (Join-Path $release 'WINDSEEKER.html'))) { throw 'Build the game first.' }
if (!(Test-Path -LiteralPath (Join-Path $dist 'index.html'))) { throw 'Build the web bundle first.' }
$webFiles = Get-ChildItem -LiteralPath $dist -Recurse -File
$playFiles = @(Get-ChildItem -LiteralPath $release -File | Where-Object { $_.Extension -in '.html','.txt' })
$shots = Join-Path $release 'shots'
if (Test-Path -LiteralPath $shots) { $playFiles += @(Get-ChildItem -LiteralPath $shots -File -Filter '*.jpg') }
New-WindseekerArchive -Name 'WINDSEEKER-Web.zip' -Base $dist -Files $webFiles
New-WindseekerArchive -Name 'WINDSEEKER-Play.zip' -Base $release -Files $playFiles
