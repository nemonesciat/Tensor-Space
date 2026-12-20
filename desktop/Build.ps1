param([ValidatePattern('^[0-9]+(\.[0-9]+){1,3}$')][string]$VersionFolder)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$version = '1.0.4402.50'
$cache = Join-Path $root 'node_modules'
$zip = Join-Path $cache "webview2-$version.zip"
$package = Join-Path $cache "webview2-$version"
$out = Join-Path $root 'desktop\out'
if ($VersionFolder) { $out = Join-Path $out $VersionFolder }
New-Item -ItemType Directory -Path $out,$cache,$package -Force | Out-Null
if (!(Test-Path -LiteralPath $zip)) {
  Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile $zip
}
if ((Get-FileHash $zip).Hash -ne 'CE932A5FC2E49A050839434EEC3D31F8FF0B7CB8E2FFCC79CB541B256F4B1F2B') {throw 'WebView2 package checksum mismatch.'}
tar -xf $zip -C $package lib/net462/Microsoft.Web.WebView2.Core.dll lib/net462/Microsoft.Web.WebView2.WinForms.dll build/native/x64/WebView2Loader.dll LICENSE.txt
if ($LASTEXITCODE) {throw 'Unable to unpack WebView2.'}
Copy-Item "$package/lib/net462/*.dll","$package/build/native/x64/WebView2Loader.dll","$package/LICENSE.txt" -Destination $out
$compiler = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
& $compiler /nologo /target:winexe /platform:x64 "/out:$out\Tensor Space.exe" "/resource:$root\Tensor Space.html,Workbench" "/reference:$out\Microsoft.Web.WebView2.Core.dll" "/reference:$out\Microsoft.Web.WebView2.WinForms.dll" "$PSScriptRoot\TensorSpace.cs"
if ($LASTEXITCODE) {throw 'Windows build failed.'}
node "$root\tensor.mjs" pack "$root\examples\jacobi.proof.json" "$root\examples\indexed.schematic.json" "$root\examples\curvature.schematic.json" "$root\examples\brackets.library.json" > "$out\Starter.catalog.json"
if ($LASTEXITCODE) {throw 'Starter catalog failed.'}
Copy-Item -LiteralPath "$root\public\atlas.catalog.json" -Destination $out
Copy-Item -LiteralPath "$root\LICENSE" -Destination "$out\Tensor-Space-LICENSE.txt"
Write-Output "$out\Tensor Space.exe"
