import SwiftUI

struct GreetingScreen: View {
    @State private var model = GreetingModel()
    @FocusState private var nameFocused: Bool

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 24) {
                VStack(alignment: .leading, spacing: 8) {
                    Text("Shared Swift core")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(.tint)
                        .textCase(.uppercase)
                    Text("One core. Two native shells.")
                        .font(.largeTitle.bold())
                    Text("This screen is SwiftUI. The greeting and validation arrive from MobileCore, compiled once for iOS and Android.")
                        .foregroundStyle(.secondary)
                }

                VStack(alignment: .leading, spacing: 4) {
                    TextField(
                        "Product name",
                        text: Binding(
                            get: { model.name },
                            set: { model.updateName($0) },
                        ),
                    )
                    .textFieldStyle(.roundedBorder)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                    .focused($nameFocused)
                    .submitLabel(.done)
                    .onSubmit { nameFocused = false }
                    .accessibilityLabel("Product name")

                    Text(model.validationMessage ?? "Lowercase letters, digits, and single hyphens.")
                        .font(.footnote)
                        .foregroundStyle(model.validationMessage == nil ? Color.secondary : Color.red)
                }

                Button("Say hello") {
                    nameFocused = false
                }
                .buttonStyle(.borderedProminent)

                VStack(alignment: .leading, spacing: 8) {
                    Text("From Swift")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                        .textCase(.uppercase)
                    Text(model.greeting)
                        .font(.title2.weight(.semibold))
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(24)
                .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 24, style: .continuous))
                .accessibilityElement(children: .combine)
            }
            .frame(maxWidth: 640, alignment: .leading)
            .padding(24)
        }
        .background(Color(uiColor: .systemGroupedBackground))
    }
}

#Preview {
    GreetingScreen()
}
