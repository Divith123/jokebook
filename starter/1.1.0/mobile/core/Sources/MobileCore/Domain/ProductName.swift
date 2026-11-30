import Foundation

public struct ProductName: Equatable, Sendable {
    public let value: String

    public init?(_ rawValue: String) {
        let normalized = rawValue.trimmingCharacters(in: .whitespacesAndNewlines)
        guard (1...63).contains(normalized.count),
              normalized.range(of: #"^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$"#, options: .regularExpression) != nil,
              normalized.range(of: #"^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$"#, options: .regularExpression) == nil else {
            return nil
        }

        value = normalized
    }
}
