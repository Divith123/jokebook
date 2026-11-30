public protocol GreetingProviding: Sendable {
    func greeting(for name: String) -> Greeting
}
