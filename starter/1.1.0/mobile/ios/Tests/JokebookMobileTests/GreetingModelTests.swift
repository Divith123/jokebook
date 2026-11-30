import Testing
@testable import JokebookMobile

@MainActor
struct GreetingModelTests {
    @Test
    func emptyNameUsesTheCoreFallback() {
        let model = GreetingModel()

        #expect(model.greeting == "Hello from the shared Swift core.")
        #expect(model.validationMessage == nil)
    }

    @Test
    func validNameComesFromTheCore() {
        let model = GreetingModel()
        model.updateName("acme")

        #expect(model.name == "acme")
        #expect(model.greeting == "Hello, acme.")
        #expect(model.validationMessage == nil)
    }

    @Test
    func invalidNameSurfacesSharedValidation() {
        let model = GreetingModel()
        model.updateName("Bad_Name")

        #expect(model.validationMessage?.isEmpty == false)
    }
}
