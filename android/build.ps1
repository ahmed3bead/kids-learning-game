# Builds the offline Android app (APK) from the game files, without Gradle.
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$sdk  = "$env:LOCALAPPDATA\Android\Sdk"
$bt   = "$sdk\build-tools\36.1.0"
$jar  = "$sdk\platforms\android-36\android.jar"
$jdk  = 'C:\Program Files\JetBrains\PhpStorm 2026.2.3\jbr'
$env:JAVA_HOME = $jdk
$out  = "$here\build"
if (Test-Path $out) { Remove-Item -Recurse -Force $out }
New-Item -ItemType Directory -Force "$out\gen","$out\classes","$out\dex","$out\assets\www","$out\res" | Out-Null

# game files go inside the app
Copy-Item -Recurse "$here\..\app\*" "$out\assets\www\"

# offline Arabic speech model and the speech library (downloaded into vendor\, not kept in git)
$vend  = "$here\vendor"
$model = (Get-ChildItem "$vend\model" -Directory | Select-Object -First 1).FullName
New-Item -ItemType Directory -Force "$out\assets\models\ar" | Out-Null
Copy-Item "$model\encoder_model.ort","$model\decoder_model_merged.ort","$model\tokens.txt" "$out\assets\models\ar\"
# (Husary recitation of Al-Fatiha and Juz Amma is in app\quran\audio and comes in with the game files; other surahs download on demand)
$libs = @("$vend\aar\classes.jar", (Get-ChildItem "$vend\dl\kotlin-stdlib-*.jar" | Select-Object -First 1).FullName)

& "$bt\aapt2.exe" compile --dir "$here\res" -o "$out\res\res.zip"
# -0 ort: keep the model files uncompressed so they load straight from the app
& "$bt\aapt2.exe" link -I $jar --manifest "$here\AndroidManifest.xml" -A "$out\assets" -0 ort `
   --min-sdk-version 24 --target-sdk-version 36 --version-code 11 --version-name 2.4.0 `
   --java "$out\gen" -o "$out\unsigned.apk" "$out\res\res.zip"

$srcs = (Get-ChildItem -Recurse "$here\src","$out\gen" -Filter *.java).FullName
& "$jdk\bin\javac.exe" --release 17 -classpath ($jar + ';' + ($libs -join ';')) -d "$out\classes" -nowarn $srcs
$cls = (Get-ChildItem -Recurse "$out\classes" -Filter *.class).FullName
& "$bt\d8.bat" --release --min-api 24 --lib $jar --output "$out\dex" $cls $libs

# add the dex files and the speech library's native code (64-bit ARM only) to the apk
python -c "import zipfile,sys,glob,os; z=zipfile.ZipFile(sys.argv[1],'a'); [z.write(f, os.path.basename(f)) for f in sorted(glob.glob(sys.argv[2]+'/*.dex'))]; [z.write(f, 'lib/arm64-v8a/'+os.path.basename(f)) for f in glob.glob(sys.argv[3]+'/*.so')]; z.close()" "$out\unsigned.apk" "$out\dex" "$vend\aar\jni\arm64-v8a"

& "$bt\zipalign.exe" -f -p 4 "$out\unsigned.apk" "$out\aligned.apk"

# local signing key (kept next to this script, only for installing on the family tablet)
$ks = "$here\kids-game.keystore"; $pwFile = "$here\keystore-password.txt"
if (-not (Test-Path $pwFile)) { -join ((48..57)+(65..90)+(97..122) | Get-Random -Count 20 | ForEach-Object {[char]$_}) | Set-Content -NoNewline $pwFile }
$pw = Get-Content -Raw $pwFile
if (-not (Test-Path $ks)) {
  & "$jdk\bin\keytool.exe" -genkeypair -keystore $ks -alias kids -keyalg RSA -keysize 2048 -validity 10000 `
     -storepass $pw -keypass $pw -dname "CN=Kids Learning Game" | Out-Null
}
& "$bt\apksigner.bat" sign --ks $ks --ks-key-alias kids --ks-pass "pass:$pw" --key-pass "pass:$pw" --out "$here\kids-game.apk" "$out\aligned.apk"
& "$bt\apksigner.bat" verify "$here\kids-game.apk"
Write-Output ("APK: " + (Get-Item "$here\kids-game.apk").Length + " bytes")
