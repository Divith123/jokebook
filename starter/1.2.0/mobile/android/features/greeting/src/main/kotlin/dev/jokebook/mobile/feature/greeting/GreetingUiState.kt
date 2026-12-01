package dev.jokebook.mobile.feature.greeting

data class GreetingUiState(
    val name: String,
    val greeting: String,
    val validationMessage: String?,
)
