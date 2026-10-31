import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:flutter_dotenv/flutter_dotenv.dart';

import 'providers/flight_provider.dart';
import 'providers/source_email_provider.dart';
import 'features/home/screens/home_screen.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await dotenv.load(fileName: ".env");
  runApp(const AppProviders(child: FlightTrackerApp()));
}

/// Root provider wiring, shared between [main] and widget tests.
///
/// [SourceEmailProvider] fetches/holds the forwarding email address, and
/// [FlightProvider] listens for it via [FlightProvider.onSourceEmailChanged]
/// to sync emails and load flights as soon as an alias is available.
class AppProviders extends StatelessWidget {
  const AppProviders({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => SourceEmailProvider()),
        ChangeNotifierProxyProvider<SourceEmailProvider, FlightProvider>(
          create: (_) => FlightProvider(),
          update: (_, sourceEmail, flightProvider) {
            flightProvider!.onSourceEmailChanged(sourceEmail);
            return flightProvider;
          },
        ),
      ],
      child: child,
    );
  }
}

class FlightTrackerApp extends StatelessWidget {
  const FlightTrackerApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Flight Tracker',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorSchemeSeed: const Color(0xFF1565C0), // deep blue
        brightness: Brightness.light,
      ),
      darkTheme: ThemeData(
        useMaterial3: true,
        colorSchemeSeed: const Color(0xFF1565C0),
        brightness: Brightness.dark,
      ),
      home: const HomeScreen(),
    );
  }
}
