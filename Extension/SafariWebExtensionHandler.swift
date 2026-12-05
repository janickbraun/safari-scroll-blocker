//
//  SafariWebExtensionHandler.swift
//  Scroll Blocker Extension
//
//  Native-Messaging-Endpunkt. In v1 ungenutzt: Die Erweiterung braucht keine
//  native Logik und sendet keine Daten an die App (siehe PLAN.md 5/M6).
//

import SafariServices

final class SafariWebExtensionHandler: NSObject, NSExtensionRequestHandling {
    func beginRequest(with context: NSExtensionContext) {
        context.completeRequest(returningItems: [], completionHandler: nil)
    }
}
