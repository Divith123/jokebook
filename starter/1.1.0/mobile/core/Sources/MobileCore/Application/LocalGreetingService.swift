public struct LocalGreetingService: GreetingProviding {
    public init() {}

    public func greeting(for name: String) -> Greeting {
        Greeting(name: name)
    }
}
