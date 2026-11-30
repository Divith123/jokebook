// Native facades keep SwiftUI and the JNI adapter on the same rules.
// Keep the surface limited to values that both bridges handle safely.

public func greeting(_ name: String) -> String {
    LocalGreetingService().greeting(for: name).message
}

public func productNameValidation(_ name: String) -> String {
    ProductName(name) == nil
        ? "Use 1–63 lowercase letters, digits and single hyphens, starting with a letter."
        : ""
}
