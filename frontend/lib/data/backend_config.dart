import 'package:flutter_dotenv/flutter_dotenv.dart';

/// Base URL of the backend. For a USB-connected Android device or emulator,
/// run `adb reverse tcp:3000 tcp:3000` so `localhost` reaches the host machine.
String get baseBackendUrl =>
    dotenv.env['BASE_BACKEND_URL'] ?? 'http://localhost:3000';

const backendRequestTimeout = Duration(seconds: 20);
