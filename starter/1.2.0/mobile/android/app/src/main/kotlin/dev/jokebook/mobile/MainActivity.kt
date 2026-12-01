package dev.jokebook.mobile

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import dev.jokebook.mobile.bridge.SwiftGreetingProvider
import dev.jokebook.mobile.design.JokebookTheme
import dev.jokebook.mobile.feature.greeting.GreetingScreen

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            JokebookTheme {
                val provider = remember { SwiftGreetingProvider() }
                GreetingScreen(provider = provider, modifier = Modifier.fillMaxSize())
            }
        }
    }
}
