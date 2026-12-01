# Mobile workspace

This workspace is the mobile overlay for a Jokebook starter. It contains one
shared Swift core, a native SwiftUI iOS app and a native Jetpack Compose Android
app. The core owns domain types and application services; each shell owns its
navigation, presentation and platform integration.

From the product root, `pnpm dev:mobile` starts the API on `0.0.0.0:3000` and
launches the mobile app. It uses an iOS simulator on macOS and a connected
Android device or emulator elsewhere. Set `MOBILE_PLATFORM=ios` or
`MOBILE_PLATFORM=android` to override that choice, and `IOS_SIMULATOR` to pick a
simulator by name or UDID. The command prints the LAN URL of the API so a
physical device on the same network can use it.

Debug builds allow plain HTTP to local addresses: iOS declares local-network
access and `NSAllowsLocalNetworking`, and Android permits cleartext traffic in
its debug manifest. Accept the iOS local-network prompt the first time the app
connects. For a physical iPhone or iPad, put the device on the same network,
open `ios/JokebookMobile.xcodeproj` in Xcode, select the device and your signing
team, and run the app; `pnpm dev:mobile` automates the simulator path. Android
devices are installed and launched with `adb`.

```text
apps/mobile/
  core/                     SwiftPM package (MobileCore + MobileCoreAndroid)
  ios/                      SwiftUI app, unit tests and XcodeGen project spec
  android/
    app/                    Android application module
    features/greeting/      Feature UI, presenter and unit tests
    design-system/          Compose theme and shared components
    platform/               Platform interfaces the feature modules consume
    swift-bridge/           Swift build and JNI packaging for Android
    gradle/                 Version catalog and wrapper
```

`android/swift-bridge` compiles `core/` for
`aarch64-unknown-linux-android24` with the official Swift SDK for Android. The
swift-java plugin generates the Java facade and JNI library. The APK packages
`libMobileCoreAndroid.so`, `libSwiftJava.so` and the NDK's `libc++_shared.so`.
The Swift runtime is linked statically. The starter targets `arm64-v8a` only.

## Prerequisites

- macOS with **Xcode 27.2** and its command-line tools.
- **Swift 6.4.3** installed with [Swiftly](https://www.swift.org/install/swiftly/):

  ```sh
  curl -O https://download.swift.org/swiftly/darwin/swiftly.pkg
  installer -pkg swiftly.pkg -target CurrentUserHomeDirectory
  ~/.swiftly/bin/swiftly init --quiet-shell-followup
  swiftly install 6.4.3
  ```

  Keep `~/.swiftly/bin` on `PATH`. The Android bridge runs
  `swiftly run +6.4.3`; set `SWIFTLY_PATH` if the binary lives elsewhere.

- The **Swift SDK for Android 6.4.3**:

  ```sh
  swift sdk install \
    https://download.swift.org/swift-6.4.3-release/android-sdk/swift-6.4.3-RELEASE/swift-6.4.3-RELEASE_android.artifactbundle.tar.gz \
    --checksum a78839edf4ec161e03b9f1e22a0ef94e565ece3f3ce5c03e3c79246c6b71f0a9
  ```

- **Android SDK platform 37**, build-tools 37 and **NDK 30.0.16248370**. Export
  `ANDROID_HOME` or `ANDROID_SDK_ROOT`, and point `ANDROID_NDK_HOME` at the NDK:

  ```sh
  export ANDROID_NDK_HOME="$HOME/Library/Android/sdk/ndk/android-ndk-r30"
  ```

- **JDK 17 or newer** on `JAVA_HOME`. JDK 25 was used for starter verification.
- [XcodeGen](https://github.com/yonaskolb/XcodeGen) **2.49.0**:
  `brew install xcodegen`.
- **swift-java 0.7.0** `SwiftKitCore` in Maven Local. It is not published to
  Maven Central, so install it once from the official source:

  ```sh
  git clone https://github.com/swiftlang/swift-java.git
  cd swift-java
  git checkout 0.7.0
  ./gradlew :SwiftKitCore:publishToMavenLocal \
    -PswiftkitVersion=0.7.0 -PskipSamples=true
  ```

## Shared core

```sh
cd core
swiftly run +6.4.3 swift test
swiftly run +6.4.3 swift build
```

`MobileCore` uses Foundation-only values at the cross-platform boundary.
`MobileCoreAndroid` exposes the JNI facade defined in `swift-java.config` under
the Java package `dev.jokebook.mobile.core`. Keep that surface limited to
strings, numbers, booleans and simple records.

## Android

```sh
cd android
./gradlew :app:assembleDebug :app:assembleRelease \
  :features:greeting:testDebugUnitTest
```

Install on an arm64 device or emulator:

```sh
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

Gradle dependency locking is enabled for every configuration. The committed
`gradle.lockfile` files and `settings-gradle.lockfile` are part of the build.
Update them deliberately with `--write-locks` after a dependency change.

## iOS

The Xcode project is generated, not edited by hand. Change `project.yml` and
regenerate it:

```sh
cd ios
xcodegen generate
xcodebuild -project JokebookMobile.xcodeproj -scheme JokebookMobile \
  -destination 'platform=iOS Simulator,name=iPhone 17' \
  -skipPackagePluginValidation -skipMacroValidation \
  CODE_SIGNING_ALLOWED=NO test
```

Choose any installed simulator with `xcrun simctl list devices available`.
Opening the workspace in Xcode also requires the package plugin and macro
validation prompts to be accepted for the local `swift-java` package.

## Identity and release

The starter identity is `dev.jokebook.mobile`:

- Android: `applicationId` and namespace in `android/app/build.gradle.kts`.
- iOS: `PRODUCT_BUNDLE_IDENTIFIER` and `bundleIdPrefix` in `ios/project.yml`.

Replace both before shipping. Keep the Swift package name and Java package unless
you also update `ios/project.yml`, `swift-java.config`, the Kotlin imports and
the Gradle project paths. Regenerate the Xcode project after editing
`project.yml`, sign with your own team and store credentials, and test on
physical arm64 hardware before release. Emulators do not cover IME, TalkBack,
VoiceOver, thermal or battery behavior.
