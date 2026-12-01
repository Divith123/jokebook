import Foundation

public struct Greeting: Equatable, Sendable {
    public let message: String

    public init(name: String) {
        let displayName = name.trimmingCharacters(in: .whitespacesAndNewlines)
        message = displayName.isEmpty
            ? "Hello from the shared Swift core."
            : "Hello, \(displayName)."
    }
}
