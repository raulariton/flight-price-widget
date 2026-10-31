/// Data model representing a single trackable flight.
class Flight {
  final String originCityIataCode;
  final String destinationCityIataCode;
  final String departureTime;
  final String arrivalTime;
  final String departureDate;
  final String? returnDate;
  final String currencyCode;
  final double price;
  final String flightOperator;
  final String flightOperatorLogoImageUrl;
  final String priceLastUpdatedDateTime;

  const Flight({
    required this.originCityIataCode,
    required this.destinationCityIataCode,
    required this.departureTime,
    required this.arrivalTime,
    required this.departureDate,
    this.returnDate,
    required this.currencyCode,
    required this.price,
    required this.flightOperator,
    required this.flightOperatorLogoImageUrl,
    required this.priceLastUpdatedDateTime,
  });

  Flight.fromJson(Map<String, dynamic> json)
    : originCityIataCode = json['originCityIataCode'] as String,
      destinationCityIataCode = json['destinationCityIataCode'] as String,
      departureTime = json['departureTime'] as String,
      arrivalTime = json['arrivalTime'] as String,
      departureDate = json['departureDate'] as String,
      returnDate = json['returnDate'] as String?,
      currencyCode = json['currencyCode'] as String,
      price = (json['price'] as num).toDouble(),
      flightOperator = json['flightOperator'] as String,
      flightOperatorLogoImageUrl = json['flightOperatorLogoImageUrl'] as String,
      priceLastUpdatedDateTime = json['priceLastUpdatedDateTime'] as String;
}
