import Foundation
import MobileCore
import Observation

@MainActor
@Observable
final class GreetingModel {
    private(set) var name = ""
    private(set) var greeting = MobileCore.greeting("")
    private(set) var validationMessage: String?

    func updateName(_ value: String) {
        name = value
        greeting = MobileCore.greeting(value)
        let message = MobileCore.productNameValidation(value)
        validationMessage = message.isEmpty ? nil : message
    }
}
