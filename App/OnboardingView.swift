//
//  OnboardingView.swift
//  Scroll Blocker
//

import SwiftUI

struct OnboardingView: View {
    @Environment(\.openURL) private var openURL

    var body: some View {
        NavigationStack {
            List {
                Section {
                    VStack(alignment: .leading, spacing: 8) {
                        Image(systemName: "hand.raised.fill")
                            .font(.system(size: 40, weight: .semibold))
                            .foregroundStyle(.white)
                            .frame(width: 72, height: 72)
                            .background(
                                LinearGradient(colors: [.indigo, .pink, .orange],
                                               startPoint: .topLeading, endPoint: .bottomTrailing),
                                in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                        Text("Instagram und TikTok ohne Endlos-Feed. DMs, Suche, Profile und Stories bleiben.")
                            .font(.body)
                            .foregroundStyle(.secondary)
                    }
                    .padding(.vertical, 6)
                }

                Section("Einrichten") {
                    Step(number: 1, title: "Erweiterung aktivieren",
                         text: "Einstellungen → Apps → Safari → Erweiterungen → Scroll Blocker → einschalten.")
                    Step(number: 2, title: "Websites erlauben",
                         text: "Dort unter „Berechtigungen“ instagram.com und tiktok.com auf „Erlauben“ stellen – oder in Safari über das Erweiterungs-Symbol „Immer erlauben“ wählen.")
                    Step(number: 3, title: "Privates Surfen",
                         text: "Optional „In privaten Tabs erlauben“ einschalten, damit die Sperren auch dort gelten.")
                    Button("iOS-Einstellungen öffnen") {
                        if let url = URL(string: UIApplication.openSettingsURLString) { openURL(url) }
                    }
                }

                Section("Wichtig") {
                    Step(symbol: "safari", title: "Nur in Safari-Tabs",
                         text: "Erweiterungen laufen nicht in Web-Apps vom Home-Bildschirm. Beim „Zum Home-Bildschirm“ deshalb „Als Web-App öffnen“ ausschalten.")
                    Step(symbol: "gearshape", title: "Einstellungen",
                         text: "Schalter und „Pausieren“ findest du in Safari: auf instagram.com oder tiktok.com das Erweiterungs-Symbol in der Adressleiste antippen.")
                }

                Section("Tipp") {
                    Step(symbol: "app.badge.checkmark", title: "Apps deinstallieren?",
                         text: "Solange die Instagram- und TikTok-Apps installiert sind, öffnen geteilte Links aus iMessage oder WhatsApp die App statt Safari – dort wirkt die Erweiterung nicht.")
                }

                Section {
                    Text("Keine Datenerfassung, keine Server. Alles bleibt auf deinem iPhone.")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }
            .navigationTitle("Scroll Blocker")
        }
    }
}

private struct Step: View {
    var number: Int? = nil
    var symbol: String? = nil
    let title: String
    let text: String

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            Group {
                if let number {
                    Text("\(number)")
                        .font(.subheadline.bold())
                        .foregroundStyle(.white)
                        .frame(width: 26, height: 26)
                        .background(Circle().fill(Color.accentColor))
                } else if let symbol {
                    Image(systemName: symbol)
                        .font(.body)
                        .frame(width: 26, height: 26)
                        .foregroundStyle(Color.accentColor)
                }
            }
            VStack(alignment: .leading, spacing: 3) {
                Text(title).font(.headline)
                Text(text).font(.subheadline).foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .padding(.vertical, 4)
    }
}

#Preview {
    OnboardingView()
}
