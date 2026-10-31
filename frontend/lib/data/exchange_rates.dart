import 'package:currency_converter_pro/currency_converter_pro.dart';
import 'package:flutter/foundation.dart';

/// Live exchange rates via `currency_converter_pro`, which fetches from
/// currency-api (falling back to Frankfurter) and caches rates on device,
/// so the last known rates keep working offline.
class ExchangeRates {
  ExchangeRates({CurrencyConverterPro? converter})
      : _converter = converter ??
            CurrencyConverterPro(
              provider: FallbackCurrencyProvider([
                DefaultCurrencyProvider(),
                FrankfurterProvider(),
              ]),
              cacheDuration: const Duration(hours: 12),
            );

  final CurrencyConverterPro _converter;
  final Map<String, double> _rates = {};

  /// Rate to multiply an amount in [from] by to get [to], if loaded.
  double? rate(String from, String to) =>
      from == to ? 1 : _rates[_key(from, to)];

  /// Fetches (or reads from cache) every missing `(from, to)` pair.
  Future<void> load(Iterable<(String, String)> pairs) async {
    final missing = pairs.toSet().where((p) => rate(p.$1, p.$2) == null);

    await Future.wait(missing.map((pair) async {
      final (from, to) = pair;
      try {
        _rates[_key(from, to)] = await _converter
            .fetchExchangeRate(fromCurrency: from, toCurrency: to)
            .timeout(const Duration(seconds: 15));
      } catch (error) {
        if (kDebugMode) {
          debugPrint('[ExchangeRates] $from → $to unavailable: $error');
        }
      }
    }));
  }

  static String _key(String from, String to) =>
      '${from.toUpperCase()}:${to.toUpperCase()}';
}
