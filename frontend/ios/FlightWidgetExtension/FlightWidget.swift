import WidgetKit
import SwiftUI

// MARK: - Data model

/// Mirrors the data written by Flutter's FlightProvider via home_widget.
/// Keys must match the constants in lib/providers/flight_provider.dart.
struct FlightEntry: TimelineEntry {
    let date: Date
    let origin: String
    let destination: String
    let carrier: String
    let price: String
    let departureDate: String
    let updatedAt: String

    var hasFlight: Bool { !origin.isEmpty && !destination.isEmpty }
}

// MARK: - UserDefaults key constants (must match Flutter side)

private let kAppGroup     = "group.com.example.flutterFlightWidget"
private let kOrigin       = "widget_origin"
private let kDestination  = "widget_destination"
private let kCarrier      = "widget_carrier"
private let kPrice        = "widget_price"
private let kDate         = "widget_date"
private let kUpdated      = "widget_updated"

// MARK: - Design tokens (mirror lib/theme/app_theme.dart / DESIGN.md)

private extension Color {
    init(hex: UInt32) {
        self.init(
            red:   Double((hex >> 16) & 0xFF) / 255,
            green: Double((hex >> 8) & 0xFF) / 255,
            blue:  Double(hex & 0xFF) / 255
        )
    }

    static let surface       = Color(hex: 0x1D283F) // Level 2 surface
    static let textPrimary   = Color(hex: 0xF0F4FC)
    static let textSecondary = Color(hex: 0x8FA0BC)
    static let textMuted     = Color(hex: 0x536585)
    static let aeroCyan      = Color(hex: 0x00E5FF)
}

// MARK: - Timeline provider

/// Reads data from the shared App Group UserDefaults container
/// (populated by Flutter via home_widget) and provides a single timeline entry.
struct FlightProvider: TimelineProvider {
    /// Placeholder shown while the widget gallery renders a preview.
    func placeholder(in context: Context) -> FlightEntry {
        .sample
    }

    /// Snapshot used in the widget picker.
    func getSnapshot(in context: Context, completion: @escaping (FlightEntry) -> Void) {
        let entry = readEntry()
        completion(context.isPreview && !entry.hasFlight ? .sample : entry)
    }

    /// Returns one entry and tells WidgetKit not to schedule automatic refreshes.
    /// The Flutter app triggers refreshes by calling HomeWidget.updateWidget().
    func getTimeline(in context: Context, completion: @escaping (Timeline<FlightEntry>) -> Void) {
        let entry = readEntry()
        // .never means WidgetKit will only reload when explicitly requested
        // (i.e., when Flutter calls WidgetCenter.shared.reloadAllTimelines).
        let timeline = Timeline(entries: [entry], policy: .never)
        completion(timeline)
    }

    // MARK: Private helpers

    private func readEntry() -> FlightEntry {
        let defaults = UserDefaults(suiteName: kAppGroup)
        return FlightEntry(
            date:          Date(),
            origin:        defaults?.string(forKey: kOrigin)       ?? "",
            destination:   defaults?.string(forKey: kDestination)  ?? "",
            carrier:       defaults?.string(forKey: kCarrier)      ?? "",
            price:         defaults?.string(forKey: kPrice)        ?? "---",
            departureDate: defaults?.string(forKey: kDate)         ?? "",
            updatedAt:     defaults?.string(forKey: kUpdated)      ?? ""
        )
    }
}

extension FlightEntry {
    static let sample = FlightEntry(
        date: .now,
        origin: "OTP",
        destination: "LHR",
        carrier: "Wizz Air",
        price: "1.596,00 lei",
        departureDate: "Fri, Dec 18, 2026",
        updatedAt: "14:25"
    )
}

// MARK: - Widget view

struct FlightWidgetEntryView: View {
    @Environment(\.widgetFamily) private var family
    var entry: FlightEntry

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            header

            Text(subtitle)
                .font(.system(size: family == .systemSmall ? 11 : 12))
                .foregroundColor(.textSecondary)
                .lineLimit(1)

            Spacer(minLength: 8)

            // Price hero — tabular figures so updates don't shift the layout
            Text(entry.price)
                .font(.system(size: family == .systemSmall ? 24 : 32, weight: .bold, design: .rounded))
                .monospacedDigit()
                .tracking(-0.5)
                .foregroundColor(.textPrimary)
                .lineLimit(1)
                .minimumScaleFactor(0.5)

            if !entry.updatedAt.isEmpty {
                Text("Updated \(entry.updatedAt)")
                    .font(.system(size: 10, weight: .medium, design: .monospaced))
                    .foregroundColor(.textMuted)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    @ViewBuilder
    private var header: some View {
        if entry.hasFlight {
            HStack(alignment: .center, spacing: 8) {
                routeCodes
                    .layoutPriority(1)
                Spacer(minLength: 0)
                if family != .systemSmall {
                    LiveBadge()
                }
            }
        } else {
            Text("No flight selected")
                .font(.system(size: 15, weight: .semibold))
                .foregroundColor(.textPrimary)
        }
    }

    /// `OTP → LHR` in a monospaced face with a dimmed arrow.
    private var routeCodes: some View {
        let size: CGFloat = family == .systemSmall ? 16 : 18
        return (
            Text(entry.origin).foregroundColor(.textPrimary)
            + Text(" → ").foregroundColor(.textMuted)
            + Text(entry.destination).foregroundColor(.textPrimary)
        )
        .font(.system(size: size, weight: .bold, design: .monospaced))
        .tracking(size * 0.06)
        .lineLimit(1)
        .minimumScaleFactor(0.8)
        .accessibilityLabel("\(entry.origin) to \(entry.destination)")
    }

    private var subtitle: String {
        guard entry.hasFlight else { return "Open the app to pick a flight" }
        return [entry.carrier, entry.departureDate]
            .filter { !$0.isEmpty }
            .joined(separator: " · ")
    }
}

/// "LIVE" pill with a cyan beacon dot, signalling active tracking.
private struct LiveBadge: View {
    var body: some View {
        HStack(spacing: 5) {
            Circle()
                .fill(Color.aeroCyan)
                .frame(width: 6, height: 6)
                .shadow(color: .aeroCyan.opacity(0.6), radius: 3)
            Text("LIVE")
                .font(.system(size: 10, weight: .bold, design: .monospaced))
                .tracking(0.8)
                .foregroundColor(.aeroCyan)
        }
        .padding(.horizontal, 8)
        .padding(.vertical, 3)
        .background(Capsule().fill(Color.aeroCyan.opacity(0.12)))
        .overlay(Capsule().stroke(Color.aeroCyan.opacity(0.5), lineWidth: 1))
    }
}

/// Level 2 surface with a 1pt cyan "console edge" along the top.
private struct WidgetBackground: View {
    var body: some View {
        Color.surface
            .overlay(alignment: .top) {
                Rectangle()
                    .fill(Color.aeroCyan.opacity(0.25))
                    .frame(height: 1)
            }
    }
}

// MARK: - Widget configuration

/// "FlightWidget" must match the iOSName passed to HomeWidget.updateWidget() in Flutter.
@main
struct FlightWidget: Widget {
    let kind: String = "FlightWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: FlightProvider()) { entry in
            // Link tap opens the main Flutter app.
            // The URL is handled by onReceive(NotificationCenter...) or
            // can be intercepted via HomeWidget.widgetClicked in Flutter.
            Link(destination: URL(string: "flightwidget://open")!) {
                FlightWidgetEntryView(entry: entry)
            }
            .containerBackground(for: .widget) {
                WidgetBackground()
            }
        }
        .configurationDisplayName("Flight Price")
        .description("Track your selected flight price at a glance.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

// MARK: - Preview

#Preview(as: .systemSmall) {
    FlightWidget()
} timeline: {
    FlightEntry.sample
}

#Preview(as: .systemMedium) {
    FlightWidget()
} timeline: {
    FlightEntry.sample
    FlightEntry(
        date: .now, origin: "", destination: "", carrier: "",
        price: "---", departureDate: "", updatedAt: ""
    )
}
