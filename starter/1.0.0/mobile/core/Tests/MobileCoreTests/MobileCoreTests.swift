import Foundation
import MobileCoreAndroid
import Testing
@testable import MobileCore

@Suite("Shared mobile core")
struct MobileCoreTests {
    @Test("Product names stay portable")
    func productNames() {
        #expect(ProductName("my-product")?.value == "my-product")
        #expect(ProductName("  acme  ")?.value == "acme")
        #expect(ProductName("Bad_Name") == nil)
        #expect(ProductName("-leading") == nil)
        #expect(ProductName("con") == nil)
        #expect(ProductName("lpt9") == nil)
        #expect(ProductName("") == nil)
    }

    @Test("Greeting trims whitespace and handles an empty name")
    func greetings() {
        #expect(Greeting(name: "  Ada  ").message == "Hello, Ada.")
        #expect(Greeting(name: "   ").message == "Hello from the shared Swift core.")
    }

    @Test("The JNI facade matches the Swift API")
    func facade() {
        #expect(MobileCoreAndroid.greeting("Ada") == "Hello, Ada.")
        #expect(MobileCoreAndroid.productNameValidation("my-product").isEmpty)
        #expect(!MobileCoreAndroid.productNameValidation("Bad_Name").isEmpty)
    }
}
