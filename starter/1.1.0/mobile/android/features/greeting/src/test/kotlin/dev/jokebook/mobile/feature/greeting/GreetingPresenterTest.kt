package dev.jokebook.mobile.feature.greeting

import dev.jokebook.mobile.platform.GreetingProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class GreetingPresenterTest {
    private val provider = FakeGreetingProvider()
    private val presenter = GreetingPresenter(provider)

    @Test
    fun initialStateUsesTheEmptyName() {
        val state = presenter.initialState()

        assertEquals("", state.name)
        assertEquals("Hello from the shared core.", state.greeting)
        assertNull(state.validationMessage)
    }

    @Test
    fun validNameUpdatesTheGreeting() {
        val state = presenter.updateName("acme")

        assertEquals("Hello, acme.", state.greeting)
        assertNull(state.validationMessage)
    }

    @Test
    fun invalidNameExposesTheSharedMessage() {
        val state = presenter.updateName("-acme")

        assertEquals("Choose a valid product name.", state.validationMessage)
    }

    private class FakeGreetingProvider : GreetingProvider {
        override fun greeting(name: String): String =
            if (name.isBlank()) "Hello from the shared core." else "Hello, $name."

        override fun validationMessage(name: String): String =
            if (name.startsWith("-")) "Choose a valid product name." else ""
    }
}
