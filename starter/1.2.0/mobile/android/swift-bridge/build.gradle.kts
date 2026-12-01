import java.io.ByteArrayOutputStream
import javax.inject.Inject
import org.gradle.api.DefaultTask
import org.gradle.api.file.ConfigurableFileCollection
import org.gradle.api.file.DirectoryProperty
import org.gradle.api.file.FileSystemOperations
import org.gradle.api.provider.Property
import org.gradle.api.tasks.Input
import org.gradle.api.tasks.InputFiles
import org.gradle.api.tasks.Internal
import org.gradle.api.tasks.OutputDirectory
import org.gradle.api.tasks.TaskAction
import org.gradle.process.ExecOperations
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    alias(libs.plugins.android.library)
}

android {
    namespace = "dev.jokebook.mobile.bridge"
    compileSdk = 37

    defaultConfig {
        minSdk = 24

        ndk {
            abiFilters += "arm64-v8a"
        }
    }

    ndkVersion = "30.0.16248370"

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_17)
    }
}

dependencies {
    implementation(project(":platform"))
    implementation(libs.swiftkit.core)
}

/**
 * Compiles the shared Swift package through the official Swift SDK for Android and
 * publishes its generated Java and JNI libraries as variant source directories.
 */
abstract class BuildSwiftAndroid : DefaultTask() {
    @get:Internal
    abstract val coreDirectory: DirectoryProperty

    @get:InputFiles
    abstract val coreInputs: ConfigurableFileCollection

    @get:Input
    abstract val buildConfiguration: Property<String>

    @get:Input
    abstract val swiftlyPath: Property<String>

    @get:Input
    abstract val androidNdkPath: Property<String>

    @get:Input
    abstract val androidApiLevel: Property<Int>

    @get:OutputDirectory
    abstract val javaOutput: DirectoryProperty

    @get:OutputDirectory
    abstract val jniOutput: DirectoryProperty

    @get:Inject
    abstract val execOperations: ExecOperations

    @get:Inject
    abstract val fileSystemOperations: FileSystemOperations

    @TaskAction
    fun build() {
        val core = coreDirectory.get().asFile
        val ndkPath = androidNdkPath.get()
        check(ndkPath.isNotBlank()) {
            "Set ANDROID_NDK_HOME to the Android NDK r30 installation."
        }
        val sdkTriple = "aarch64-unknown-linux-android${androidApiLevel.get()}"
        val swiftBuild = listOf(
            swiftlyPath.get(), "run", "+6.4.3", "swift", "build",
            "--swift-sdk", sdkTriple,
            "--static-swift-stdlib",
            "-c", buildConfiguration.get(),
        )

        execOperations.exec {
            workingDir(core)
            environment("ANDROID_NDK_HOME", ndkPath)
            commandLine(swiftBuild)
        }

        val binPathOutput = ByteArrayOutputStream()
        execOperations.exec {
            workingDir(core)
            environment("ANDROID_NDK_HOME", ndkPath)
            commandLine(swiftBuild + listOf("--show-bin-path"))
            standardOutput = binPathOutput
        }
        val binPath = binPathOutput.toString()
            .lineSequence()
            .map(String::trim)
            .last(String::isNotEmpty)

        val generatedJava = core.resolve(
            ".build/plugins/outputs/core/MobileCoreAndroid/destination/JExtractSwiftPlugin/src/generated/java",
        )
        check(generatedJava.isDirectory) {
            "swift-java did not generate Java sources at $generatedJava"
        }

        val cxxShared = File(ndkPath, "toolchains/llvm/prebuilt")
            .listFiles()
            ?.asSequence()
            ?.map { it.resolve("sysroot/usr/lib/aarch64-linux-android/libc++_shared.so") }
            ?.firstOrNull(File::isFile)
        checkNotNull(cxxShared) {
            "The Android NDK at $ndkPath does not contain " +
                "libc++_shared.so for aarch64-linux-android"
        }

        fileSystemOperations.sync {
            from(generatedJava)
            into(javaOutput)
        }
        fileSystemOperations.delete {
            delete(jniOutput)
        }
        fileSystemOperations.sync {
            from(binPath) {
                include("libMobileCoreAndroid.so", "libSwiftJava.so")
            }
            from(cxxShared)
            into(jniOutput.dir("arm64-v8a"))
        }
    }
}

val swiftly = providers.environmentVariable("SWIFTLY_PATH").orElse(
    providers.provider { "${System.getProperty("user.home")}/.swiftly/bin/swiftly" },
)
val androidNdk = providers.environmentVariable("ANDROID_NDK_HOME").orElse("")

androidComponents {
    onVariants(selector().all()) { variant ->
        val taskName = "buildSwift${variant.name.replaceFirstChar { it.uppercaseChar() }}"
        val buildTask = tasks.register<BuildSwiftAndroid>(taskName) {
            group = "swift"
            description = "Compiles MobileCore for the ${variant.name} Android variant."
            coreDirectory.set(rootProject.layout.projectDirectory.dir("../core"))
            coreInputs.from(
                rootProject.fileTree("../core") {
                    include("Package.swift", "Package.resolved", "Sources/**")
                },
            )
            buildConfiguration.set(if (variant.buildType == "debug") "debug" else "release")
            swiftlyPath.set(swiftly)
            androidNdkPath.set(androidNdk)
            androidApiLevel.set(24)
            javaOutput.set(layout.buildDirectory.dir("generated/swift/java/${variant.name}"))
            jniOutput.set(layout.buildDirectory.dir("generated/swift/jni/${variant.name}"))
        }

        variant.sources.java?.addGeneratedSourceDirectory(buildTask) { it.javaOutput }
        variant.sources.jniLibs?.addGeneratedSourceDirectory(buildTask) { it.jniOutput }
    }
}
