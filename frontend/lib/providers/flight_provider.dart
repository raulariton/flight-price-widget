import 'package:flutter/foundation.dart';
import 'package:flutter_flight_widget/data/email_flights_api.dart';
import 'package:flutter_flight_widget/data/exchange_rates.dart';
import 'package:home_widget/home_widget.dart';
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../models/currency.dart';
import '../models/flight.dart';
import 'source_email_provider.dart';

// SharedPreferences keys (k for constant, _ for private)
const _kSelectedCurrency = 'selected_currency';

// home_widget App Group ID (must match iOS extension App Group)
const _kAppGroupId = 'group.com.example.flutterFlightWidget';

// home_widget keys written to the shared container
const _kwOrigin = 'widget_origin';
const _kwDestination = 'widget_destination';
const _kwCarrier = 'widget_carrier';
const _kwPrice = 'widget_price';
const _kwDate = 'widget_date';
const _kwUpdated = 'widget_updated';

/// Central state for the app — tracked flights, selected flight and currency.
///
/// On launch, syncs new price-alert emails and fetches the resulting flights
/// (see [onSourceEmailChanged]). Persists currency selection to
/// [SharedPreferences] and pushes data to the home screen widget via
/// [HomeWidget] whenever the selected flight or currency changes.
class FlightProvider extends ChangeNotifier {

  bool _isPreview = false;

  /// For widgetbook and for unit tests
  @visibleForTesting
  FlightProvider.preview({
    List<Flight> flights = const [],
    Flight? selected,
    Currency currency = Currency.ron,
    bool loading = false,
  }) : _api = null,
       _rates = null {
    _flights = flights;
    _selectedFlight = selected;
    _currency = currency;
    _loading = loading;
    _isPreview = true;
  }

  // Constructor
  FlightProvider({EmailFlightsAPI? api, ExchangeRates? rates})
    : _api = api ?? EmailFlightsAPI(),
      _rates = rates ?? ExchangeRates() {
    // run init function
    // no await so it starts in the background, spinner is shown
    // and when it finishes, notifyListeners() is called to update the UI
    _init();
  }

  final EmailFlightsAPI? _api;
  final ExchangeRates? _rates;

  // State
  List<Flight> _flights = [];
  Flight? _selectedFlight;
  Currency _currency = Currency.ron;
  bool _loading = true;
  String? _lastSyncedAliasId;

  List<Flight> get flights => _flights;
  Flight? get selectedFlight => _selectedFlight;
  Currency get currency => _currency;
  bool get loading => _loading;

  /// [flight]'s price converted to the selected currency and formatted.
  /// Shown in the flight's own currency until the rate is available.
  String formatPrice(Flight flight) {
    final rate = _rates?.rate(flight.currencyCode, _currency.code);
    if (rate == null) return formatMoney(flight.price, flight.currencyCode);
    return formatMoney(flight.price * rate, _currency.code);
  }

  /// Converts 1 [from] into [to] for display, or null if not loaded yet.
  String? rateDescription(Currency from, Currency to) {
    final rate = _rates?.rate(from.code, to.code);
    if (rate == null) return null;
    return '1 ${from.code} = ${rate.toStringAsFixed(4).replaceFirst('.', ',')} ${to.symbol}';
  }

  /// Loads rates for every flight currency into every display currency
  /// (and between display currencies, for the settings labels).
  Future<void> _loadRates() async {
    final rates = _rates;
    if (rates == null) return;

    final codes = {
      ..._flights.map((f) => f.currencyCode),
      ...Currency.values.map((c) => c.code),
    };
    await rates.load([
      for (final from in codes)
        for (final to in Currency.values)
          if (from != to.code) (from, to.code),
    ]);
    notifyListeners();
  }

  /// Private constructor
  /// Future is like promise, use async/await to handle it
  Future<void> _init() async {
    // Tell home_widget which App Group to use (required on iOS).
    await HomeWidget.setAppGroupId(_kAppGroupId);

    final preferences = await SharedPreferences.getInstance();

    final savedCurrency = preferences.getString(_kSelectedCurrency);
    if (savedCurrency != null) {
      _currency = Currency.fromCode(savedCurrency);
    }
  }

  // ── Public API ──────────────────────────────────────────────────────────────

  /// Called whenever [SourceEmailProvider]'s forwarding address (and thus its
  /// plus-addressing alias id) becomes available or changes. Triggers an
  /// email sync followed by a flights refresh, in that order, for the new
  /// alias — syncing ensures the flights fetched right after reflect the
  /// latest price-alert emails.
  ///
  /// Invoked from a ProxyProvider update (i.e. during build), so any state
  /// change that notifies listeners is deferred to a microtask.
  void onSourceEmailChanged(SourceEmailProvider sourceEmail) {
    final aliasId = sourceEmail.plusAddressingAliasId;

    if (aliasId == null) {
      // No source configured yet — stop showing the spinner.
      if (!sourceEmail.loading && _loading) {
        _loading = false;
        Future.microtask(notifyListeners);
      }
      return;
    }

    if (aliasId == _lastSyncedAliasId) return;

    _lastSyncedAliasId = aliasId;
    Future.microtask(() => _syncAndLoadFlights(aliasId));
  }

  Future<void> _syncAndLoadFlights(String aliasId) async {
    final api = _api;
    if (api == null) return;

    _loading = true;
    notifyListeners();

    // Sync must complete before fetching flights, so the fetch reflects any
    // price updates just pulled in from email. A failed sync still lets the
    // already-recorded flights load.
    try {
      await api.syncEmails(aliasId);
    } catch (error) {
      if (kDebugMode) debugPrint('[FlightProvider] sync failed: $error');
    }

    try {
      _flights = await api.getFlights(aliasId);
      _selectedFlight ??= _flights.isNotEmpty ? _flights.first : null;
    } catch (error) {
      if (kDebugMode) {
        debugPrint('[FlightProvider] flights fetch failed: $error');
      }
    }

    _loading = false;
    notifyListeners();

    await _loadRates();
    await _updateWidget();
  }

  /// Select a flight and update the widget.
  Future<void> selectFlight(Flight flight) async {

    _selectedFlight = flight;
    notifyListeners();

    if (_isPreview) {
      // Skip widget update for testing/widgetbook
      return;
    }

    await _updateWidget();
  }

  /// Change currency, persist, and update the widget.
  Future<void> setCurrency(Currency c) async {
    _currency = c;
    notifyListeners();

    if (_isPreview) {
      // Skip preferences and widget update for testing/widgetbook
      return;
    }

    final preferences = await SharedPreferences.getInstance();
    await preferences.setString(_kSelectedCurrency, c.code);
    await _updateWidget();
  }

  /// Force-refresh the widget with the currently stored values.
  /// Exposed so the UI can offer a manual refresh button.
  Future<void> refreshWidget() async => _updateWidget();

  // ── Widget update ───────────────────────────────────────────────────────────

  /// Pushes the selected flight data to the home screen widget.
  ///
  /// Each key/value pair is written via [HomeWidget.saveWidgetData] and then
  /// [HomeWidget.updateWidget] is called to trigger a visual refresh on both
  /// Android (via AppWidgetProvider) and iOS (via WidgetKit Timeline reload).
  Future<void> _updateWidget() async {

    if (_isPreview) {
      return;
    }

    final flight = _selectedFlight;
    if (flight == null) return;

    final priceFormatted = formatPrice(flight);
    final dateFormatted = DateFormat(
      'EEE, MMM d, yyyy',
    ).format(DateTime.parse(flight.departureDate));
    final updatedFormatted = DateFormat('HH:mm').format(DateTime.now());

    // Write each data field to the shared container.
    await Future.wait([
      HomeWidget.saveWidgetData(_kwOrigin, flight.originCityIataCode),
      HomeWidget.saveWidgetData(_kwDestination, flight.destinationCityIataCode),
      HomeWidget.saveWidgetData(_kwCarrier, flight.flightOperator),
      HomeWidget.saveWidgetData(_kwPrice, priceFormatted),
      HomeWidget.saveWidgetData(_kwDate, dateFormatted),
      HomeWidget.saveWidgetData(_kwUpdated, updatedFormatted),
    ]);

    // Trigger the OS to redraw the widget.
    // - Android: qualifiedAndroidName must match the AppWidgetProvider class.
    // - iOS:     iOSName must match the Widget extension kind.
    await HomeWidget.updateWidget(
      qualifiedAndroidName:
          'com.example.flutter_flight_widget.FlightWidgetProvider',
      iOSName: 'FlightWidget',
    );

    if (kDebugMode) {
      debugPrint('[FlightProvider] Widget updated → $priceFormatted');
    }
  }
}
