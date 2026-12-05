//
//  ScrollBlockerApp.swift
//  Scroll Blocker
//
//  Container-App der Safari-Erweiterung. Enthält nur die Anleitung –
//  alle Einstellungen liegen im Popup der Erweiterung in Safari.
//

import SwiftUI

@main
struct ScrollBlockerApp: App {
    var body: some Scene {
        WindowGroup {
            OnboardingView()
        }
    }
}
