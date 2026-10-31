import 'dart:convert';

import 'package:flutter_flight_widget/data/backend_config.dart';
import 'package:flutter_flight_widget/models/flight.dart';
import 'package:flutter_flight_widget/models/sync_flights.dart';
import 'package:http/http.dart' as http;

class EmailFlightsAPI {
  Future<SyncMail> syncEmails(String plusAddressingAliasId) async {
    final url = Uri.parse('$baseBackendUrl/email/sync').replace(
      queryParameters: {'plusAddressingAliasId': plusAddressingAliasId},
    );

    final res = await http.post(url).timeout(backendRequestTimeout);

    if (res.statusCode != 201) {
      throw Exception('Failed to sync with email: ${res.statusCode}');
    }

    return SyncMail.fromJson(jsonDecode(res.body) as Map<String, dynamic>);
  }

  Future<List<Flight>> getFlights(String plusAddressingAliasId) async {
    final url = Uri.parse('$baseBackendUrl/email/flights').replace(
      queryParameters: {'plusAddressingAliasId': plusAddressingAliasId},
    );

    final res = await http.get(url).timeout(backendRequestTimeout);

    if (res.statusCode != 200) {
      throw Exception('Failed to fetch flights: ${res.statusCode}');
    }

    final body = jsonDecode(res.body) as Map<String, dynamic>;
    return (body['flights'] as List)
        .map((f) => Flight.fromJson(f as Map<String, dynamic>))
        .toList();
  }
}
