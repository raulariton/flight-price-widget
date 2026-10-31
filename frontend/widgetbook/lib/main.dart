import 'package:flutter/material.dart';
import 'package:flutter_flight_widget/models/flight.dart';
import 'package:flutter_flight_widget/providers/flight_provider.dart';
import 'package:provider/provider.dart';
import 'package:widgetbook/widgetbook.dart';
import 'package:widgetbook_annotation/widgetbook_annotation.dart' as widgetbook;

// This file does not exist yet,
// it will be generated in the next step
import 'main.directories.g.dart';

void main() {
  runApp(const WidgetbookApp());
}

@widgetbook.App()
class WidgetbookApp extends StatelessWidget {
  const WidgetbookApp({super.key});

  @override
  Widget build(BuildContext context) {
    return Widgetbook.material(
      // The [directories] variable does not exist yet,
      // it will be generated in the next step
      directories: directories,
      appBuilder: ((context, child) => ChangeNotifierProvider(
        create: (_) => FlightProvider.preview(
          selected: const Flight(
            originCityIataCode: 'SFO',
            destinationCityIataCode: 'JFK',
            departureTime: '08:00',
            arrivalTime: '16:30',
            departureDate: '2025-09-15',
            returnDate: '2025-09-22',
            currencyCode: 'RON',
            price: 596.00,
            flightOperator: 'United Airlines',
            flightOperatorLogoImageUrl: 'https://example.com/logo.png',
            priceLastUpdatedDateTime: '2025-09-01T12:00:00.000Z',
          ),
        ),
        child: child,
      )),
    );
  }
}
