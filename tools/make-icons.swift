// Erzeugt die Icons (Erweiterung + App) als PNG. Aufruf: swift tools/make-icons.swift
import AppKit

func render(size: Int, to path: String, rounded: Bool) {
    let s = CGFloat(size)
    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size,
                               bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
                               colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    let rect = NSRect(x: 0, y: 0, width: s, height: s)
    let clip = rounded ? NSBezierPath(roundedRect: rect, xRadius: s * 0.225, yRadius: s * 0.225) : NSBezierPath(rect: rect)
    clip.addClip()
    let gradient = NSGradient(colors: [
        NSColor(srgbRed: 0.33, green: 0.20, blue: 0.86, alpha: 1),
        NSColor(srgbRed: 0.93, green: 0.27, blue: 0.47, alpha: 1),
        NSColor(srgbRed: 0.99, green: 0.62, blue: 0.27, alpha: 1),
    ])!
    gradient.draw(in: rect, angle: -60)

    let config = NSImage.SymbolConfiguration(pointSize: s * 0.52, weight: .semibold)
    if let symbol = NSImage(systemSymbolName: "hand.raised.fill", accessibilityDescription: nil)?
        .withSymbolConfiguration(config) {
        let tinted = NSImage(size: symbol.size, flipped: false) { r in
            symbol.draw(in: r)
            NSColor.white.set()
            r.fill(using: .sourceAtop)
            return true
        }
        let sz = tinted.size
        tinted.draw(in: NSRect(x: (s - sz.width) / 2, y: (s - sz.height) / 2, width: sz.width, height: sz.height))
    }
    NSGraphicsContext.restoreGraphicsState()
    try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: path))
}

let root = FileManager.default.currentDirectoryPath
for size in [48, 96, 128, 256, 512] {
    render(size: size, to: "\(root)/web/static/icons/icon-\(size).png", rounded: true)
}
// App-Icon: iOS rundet selbst ab → volle Fläche, ohne Transparenz.
render(size: 1024, to: "\(root)/App/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png", rounded: false)
print("Icons erzeugt")
