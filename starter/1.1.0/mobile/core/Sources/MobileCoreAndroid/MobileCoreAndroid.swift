// Top-level functions form the JNI facade consumed by Kotlin on Android.
// Keep this surface limited to values that swift-java can bridge safely.

import MobileCore

public func greeting(_ name: String) -> String {
    MobileCore.greeting(name)
}

public func productNameValidation(_ name: String) -> String {
    MobileCore.productNameValidation(name)
}
