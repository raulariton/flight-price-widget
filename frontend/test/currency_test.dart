import 'package:flutter_flight_widget/models/currency.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('formats RON and EUR Romanian-style', () {
    expect(formatMoney(1596, 'RON'), '1.596,00 lei');
    expect(formatMoney(119.92, 'EUR'), '119,92 €');
  });

  test('falls back to the ISO code for other currencies', () {
    expect(formatMoney(10, 'HUF'), '10,00 HUF');
  });

  test('unknown saved code falls back to RON', () {
    expect(Currency.fromCode('USD'), Currency.ron);
  });
}
