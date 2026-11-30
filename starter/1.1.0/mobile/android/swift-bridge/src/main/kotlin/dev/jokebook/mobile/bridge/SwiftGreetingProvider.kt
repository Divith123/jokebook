package dev.jokebook.mobile.bridge

import dev.jokebook.mobile.core.MobileCoreAndroid
import dev.jokebook.mobile.platform.GreetingProvider

class SwiftGreetingProvider : GreetingProvider {
    override fun greeting(name: String): String = MobileCoreAndroid.greeting(name)

    override fun validationMessage(name: String): String = MobileCoreAndroid.productNameValidation(name)
}
