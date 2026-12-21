$ErrorActionPreference='Stop'
$exe=(Resolve-Path 'publish/alg-convert.exe').Path
$dir=Join-Path $env:TEMP ([guid]::NewGuid().ToString())
New-Item -Type Directory $dir | Out-Null
Copy-Item 'public/banner.jpg' $dir
function Check($arguments,$expected) {
 $p=Start-Process -FilePath $exe -ArgumentList $arguments -WorkingDirectory $dir -PassThru -Wait
 if($p.ExitCode -ne $expected){ throw "Unexpected exit code $($p.ExitCode) for $arguments" }
}
try {
 Check '*.jpg --to png' 0
 Check 'banner.jpg --to png' 0
 Check 'banner.jpg --to xyz' 2
 Check 'missing.jpg --to png' 1
 if(!(Test-Path "$dir/banner (1).png")){throw 'Non-destructive numbering failed'}
 $b=[IO.File]::ReadAllBytes("$dir/banner.png")
 if([BitConverter]::ToString($b,0,4) -ne '89-50-4E-47'){throw 'Invalid PNG'}
 if(!(Test-Path 'publish/web/index.html')){throw 'Missing web app'}
} finally {Remove-Item $dir -Recurse -Force}
