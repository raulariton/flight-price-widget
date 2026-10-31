import 'package:flutter_flight_widget/data/backend_config.dart';
import 'package:http/http.dart' as http;

class AddEmailSourceAPI {
  Future<String> getForwardingAddress() async {
    final res = await http
        .get(Uri.parse('$baseBackendUrl/email'))
        .timeout(backendRequestTimeout);

    if (res.statusCode != 200) {
      throw Exception(
        'Failed to get forwarding email address: ${res.statusCode}',
      );
    }

    return res.body;
  }
}
