// Widget test for Flutter Flight Widget app.
// Tests that the home screen loads successfully.

import 'package:flutter_test/flutter_test.dart';

import 'package:flutter_flight_widget/main.dart';

void main() {
  testWidgets('App renders without crashing', (WidgetTester tester) async {
    await tester.pumpWidget(
      const AppProviders(child: FlightTrackerApp()),
    );
    // The app should render (loading spinner initially).
    expect(find.byType(FlightTrackerApp), findsOneWidget);
  });
}
