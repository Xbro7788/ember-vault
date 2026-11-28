param(
    [Parameter(Mandatory)][string]$PlatformJar,
    [Parameter(Mandatory)][string]$BuildTools,
    [Parameter(Mandatory)][string]$Keystore,
    [Parameter(Mandatory)][string]$OutDir,
    [string]$Alias = 'ember-vault',
    [ValidateRange(1, 2100000000)][int]$VersionCode = 1,
    [string]$VersionName = '1.0.0'
)
$ErrorActionPreference = 'Stop'
if (!$env:VAULT_KEYSTORE_PASSWORD) { throw 'Set VAULT_KEYSTORE_PASSWORD before building.' }
$project = Split-Path -Parent $PSScriptRoot
$jdk = Join-Path $env:JAVA_HOME 'bin'
$env:PATH = "$jdk;$env:PATH"
$output = (New-Item -ItemType Directory -Force -Path $OutDir).FullName
$stage = Join-Path $output ('build-' + [Guid]::NewGuid().ToString('N'))
$assets = New-Item -ItemType Directory -Path (Join-Path $stage 'assets') -Force
$classes = New-Item -ItemType Directory -Path (Join-Path $stage 'classes')
$dex = New-Item -ItemType Directory -Path (Join-Path $stage 'dex')
$unsigned = Join-Path $stage 'unsigned.apk'
$aligned = Join-Path $stage 'aligned.apk'
$apk = Join-Path $output "ember-vault-$VersionName.apk"

function Invoke-AndroidCommand($Executable, [string[]]$Arguments) {
    & $Executable @Arguments
    if ($LASTEXITCODE -ne 0) { throw "'$Executable' returned $LASTEXITCODE." }
}

$webFiles = 'index.html', 'styles.css', 'map.js', 'map-art.js', 'actors.js', 'game.js'
foreach ($file in $webFiles) { Copy-Item -LiteralPath (Join-Path $project $file) -Destination $assets.FullName }
$sources = @(Get-ChildItem -LiteralPath $PSScriptRoot -Filter '*.java' | ForEach-Object FullName)
Invoke-AndroidCommand (Join-Path $jdk 'javac.exe') (@('--release', '8', '-encoding', 'UTF-8', '-classpath', $PlatformJar, '-d', $classes.FullName) + $sources)
$compiled = @(Get-ChildItem -LiteralPath $classes.FullName -Recurse -Filter '*.class' | ForEach-Object FullName)
Invoke-AndroidCommand (Join-Path $BuildTools 'd8.bat') (@('--release', '--min-api', '24', '--lib', $PlatformJar, '--output', $dex.FullName) + $compiled)
Invoke-AndroidCommand (Join-Path $BuildTools 'aapt2.exe') @('link', '-I', $PlatformJar, '--manifest', (Join-Path $PSScriptRoot 'AndroidManifest.xml'),
    '-A', $assets.FullName, '--min-sdk-version', '24', '--target-sdk-version', '35', '--version-code', "$VersionCode", '--version-name', $VersionName, '-o', $unsigned)
Push-Location -LiteralPath $dex.FullName
try { Invoke-AndroidCommand (Join-Path $BuildTools 'aapt.exe') @('add', $unsigned, 'classes.dex') }
finally { Pop-Location }
Invoke-AndroidCommand (Join-Path $BuildTools 'zipalign.exe') @('-f', '4', $unsigned, $aligned)
Invoke-AndroidCommand (Join-Path $BuildTools 'apksigner.bat') @('sign', '--ks', $Keystore, '--ks-key-alias', $Alias,
    '--ks-pass', 'env:VAULT_KEYSTORE_PASSWORD', '--out', $apk, $aligned)
Invoke-AndroidCommand (Join-Path $BuildTools 'apksigner.bat') @('verify', '--verbose', '--print-certs', $apk)
[ordered]@{
    versionCode = $VersionCode
    versionName = $VersionName
    apk = [IO.Path]::GetFileName($apk)
    sha256 = (Get-FileHash -LiteralPath $apk -Algorithm SHA256).Hash.ToLowerInvariant()
} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $output 'update.json') -Encoding utf8
Write-Output $apk
