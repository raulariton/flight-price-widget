import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../../../models/flight.dart';
import '../../../models/currency.dart';

class FlightListItem extends StatelessWidget {
  const FlightListItem({
    super.key,
    required this.flight,
    required this.isSelected,
    required this.currency,
    required this.price,
    required this.onTap,
  });

  final Flight flight;
  final bool isSelected;
  final Currency currency;

  /// Price already converted to [currency] and formatted.
  final String price;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final dateStr = DateFormat(
      'EEE, MMM d yyyy',
    ).format(DateTime.parse(flight.departureDate));
    final route =
        '${flight.originCityIataCode} → ${flight.destinationCityIataCode}';

    return ListTile(
      selected: isSelected,
      selectedTileColor: colorScheme.primaryContainer.withValues(alpha: 0.35),
      onTap: onTap,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      leading: CircleAvatar(
        backgroundColor: isSelected
            ? colorScheme.primary
            : colorScheme.surfaceContainerHighest,
        child: Text(
          flight.originCityIataCode,
          style: textTheme.labelSmall?.copyWith(
            color: isSelected
                ? colorScheme.onPrimary
                : colorScheme.onSurfaceVariant,
            fontWeight: FontWeight.bold,
            fontSize: 10,
          ),
        ),
      ),
      title: Text(
        route,
        style: textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w600),
      ),
      subtitle: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(flight.flightOperator, style: textTheme.bodySmall),
          Text(dateStr,
              style: textTheme.bodySmall
                  ?.copyWith(color: colorScheme.onSurfaceVariant)),
        ],
      ),
      trailing: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Text(
            price,
            style: textTheme.titleMedium?.copyWith(
              fontWeight: FontWeight.bold,
              color: colorScheme.primary,
            ),
          ),
          Text(
            currency.code,
            style: textTheme.labelSmall
                ?.copyWith(color: colorScheme.onSurfaceVariant),
          ),
        ],
      ),
    );
  }
}