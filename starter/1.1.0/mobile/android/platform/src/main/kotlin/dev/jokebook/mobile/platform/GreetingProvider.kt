package dev.jokebook.mobile.platform

/**
 * The boundary between platform UI and the shared core.
 *
 * Android implements this with Swift/JNI in `:swift-bridge`; iOS calls MobileCore directly.
 */
interface GreetingProvider {
    fun greeting(name: String): String

    fun validationMessage(name: String): String
}
