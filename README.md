# نتعلم ونلعب — Kids Learning Game

An offline learning app for a first-grade child (Arabic, math, English, reading aloud, writing, dictation, stories, Quran), built as a WebView Android app without Gradle.

- `index.html` — the first, single-file version (also served on GitHub Pages).
- `app/` — the current game (HTML/CSS/JS). Open `app/index.html` through a local web server to try it in a browser.
- `android/` — the Android wrapper: text-to-speech, offline speech recognition, microphone, Quran recitation downloads.

## Features
- Bubo the owl speaks every instruction (tablet voice, offline).
- Lessons for Arabic, math and English with stars, stickers and spaced review.
- Reading aloud: the tablet listens and checks every word (Arabic with an in-app model, English with the system recognizer).
- Writing with stroke order: watch, trace with arrows, trace, write alone; every stroke is checked.
- Dictation, short stories with questions, a daily challenge with a streak, a daily time limit.
- Quran corner: listen (Sheikh Al-Husary), memorize ayah by ayah, recite from memory with word-by-word checking, review schedule.
- Parent area behind a question gate: settings and a progress report.

## Building the APK
Requirements: Android SDK (build-tools 36.1.0, platform android-36), a JDK 17+, Python 3.

Files that are not in this repository (download them first):
- `android/vendor/aar/` — unzip `sherpa-onnx-2.0.3.aar` from https://github.com/k2-fsa/sherpa-onnx/releases
- `android/vendor/dl/kotlin-stdlib-2.1.21.jar` — from Maven Central
- `android/vendor/model/sherpa-onnx-moonshine-base-ar-quantized-2026-02-27/` — from the sherpa-onnx `asr-models` release
- `app/quran/audio/` — `001001.mp3`…`001007.mp3` and `078001.mp3`…`114006.mp3` from https://everyayah.com/data/Husary_64kbps/

Then run `android\build.ps1`. It creates a local signing key next to the script the first time (kept out of git).

## Sources and licenses
- Quran text: Tanzil Project — https://tanzil.net (used verbatim, with attribution as its license requires).
- Recitation: Sheikh Mahmoud Khalil Al-Husary, via https://everyayah.com.
- Speech recognition: sherpa-onnx (Apache-2.0). Arabic model: Moonshine, released under the Moonshine Community License (non-commercial use only).
