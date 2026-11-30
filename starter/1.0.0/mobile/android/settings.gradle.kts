pluginManagement {
    repositories {
        google {
            content {
                includeGroupByRegex("com\\.android.*")
                includeGroupByRegex("com\\.google.*")
                includeGroupByRegex("androidx.*")
            }
        }
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        // The SwiftKit Java runtime is not on Maven Central. Publish it locally first;
        // see README.md for the pinned swift-java command.
        mavenLocal()
        google()
        mavenCentral()
    }
}

rootProject.name = "JokebookMobile"

include(":app")
include(":design-system")
include(":features:greeting")
include(":platform")
include(":swift-bridge")
