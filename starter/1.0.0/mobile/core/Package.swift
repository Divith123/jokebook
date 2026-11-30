// swift-tools-version: 6.4
// The Swift toolchain and Swift SDK for Android share the 6.4.3 release.

import PackageDescription

let package = Package(
    name: "MobileCore",
    platforms: [
        .iOS(.v18),
        .macOS(.v15),
    ],
    products: [
        .library(
            name: "MobileCore",
            targets: ["MobileCore"]
        ),
        .library(
            name: "MobileCoreAndroid",
            type: .dynamic,
            targets: ["MobileCoreAndroid"]
        ),
    ],
    dependencies: [
        .package(url: "https://github.com/swiftlang/swift-java", exact: "0.7.0"),
    ],
    targets: [
        .target(name: "MobileCore"),
        .target(
            name: "MobileCoreAndroid",
            dependencies: [
                "MobileCore",
                .product(name: "SwiftJava", package: "swift-java"),
            ],
            plugins: [
                .plugin(name: "JExtractSwiftPlugin", package: "swift-java"),
            ]
        ),
        .testTarget(
            name: "MobileCoreTests",
            dependencies: ["MobileCore", "MobileCoreAndroid"]
        ),
    ]
)
