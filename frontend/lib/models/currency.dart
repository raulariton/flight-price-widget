import 'package:intl/intl.dart';

/// Display currencies the user can choose from in settings.
enum Currency {
  ron('RON', 'lei'),
  eur('EUR', '€');

  const Currency(this.code, this.symbol);

  final String code;
  final String symbol;

  static Currency fromCode(String code) => Currency.values
      .firstWhere((c) => c.code == code, orElse: () => Currency.ron);
}

final _amountFormat = NumberFormat('#,##0.00', 'ro');

/// Formats [amount] in the ISO currency [code] Romanian-style,
/// e.g. `1.596,00 lei` or `119,92 €`.
String formatMoney(num amount, String code) {
  final symbol = Currency.values
          .where((c) => c.code == code)
          .map((c) => c.symbol)
          .firstOrNull ??
      code;
  return '${_amountFormat.format(amount)} $symbol';
}
