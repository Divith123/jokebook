package dev.jokebook.mobile.feature.greeting

import dev.jokebook.mobile.platform.GreetingProvider

class GreetingPresenter(private val provider: GreetingProvider) {
    fun initialState(): GreetingUiState = stateFor("")

    fun updateName(rawName: String): GreetingUiState = stateFor(rawName)

    private fun stateFor(name: String): GreetingUiState = GreetingUiState(
        name = name,
        greeting = provider.greeting(name),
        validationMessage = provider.validationMessage(name).takeIf(String::isNotBlank),
    )
}
