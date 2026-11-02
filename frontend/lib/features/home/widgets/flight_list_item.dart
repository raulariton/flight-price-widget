import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../../../models/flight.dart';
import '../../../models/currency.dart';
import '../../../theme/app_theme.dart';
import '../../../widgets/route_codes.dart';

/// Watchlist row: route codes, carrier + date, current fare and a
/// selection indicator showing which flight feeds the home screen widget.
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
    final textTheme = Theme.of(context).textTheme;
    final dateStr = DateFormat(
      'EEE, MMM d',
    ).format(DateTime.parse(flight.departureDate));

    return Padding(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.margin,
        vertical: AppSpacing.xs,
      ),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 150),
        curve: Curves.easeOut,
        decoration: level1Decoration(
          borderColor: isSelected ? AppColors.cyan : null,
        ).copyWith(
          boxShadow: isSelected
              ? [
                  BoxShadow(
                    color: AppColors.cyan.withValues(alpha: 0.18),
                    blurRadius: 20,
                  ),
                ]
              : null,
        ),
        child: Material(
          type: MaterialType.transparency,
          child: InkWell(
            onTap: onTap,
            borderRadius: BorderRadius.circular(AppRadii.card),
            child: Padding(
              padding: const EdgeInsets.all(AppSpacing.md),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        RouteCodes(
                          origin: flight.originCityIataCode,
                          destination: flight.destinationCityIataCode,
                        ),
                        const SizedBox(height: AppSpacing.xs),
                        Text(
                          '${flight.flightOperator} · $dateStr',
                          style: textTheme.bodySmall?.copyWith(
                            color: AppColors.textSecondary,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: AppSpacing.md),
                  Text(
                    price,
                    style: AppTextStyles.priceCard(
                      color: isSelected
                          ? AppColors.cyan
                          : AppColors.textPrimary,
                    ),
                  ),
                  const SizedBox(width: AppSpacing.md),
                  _SelectionDot(isSelected: isSelected),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Concentric ring indicator — filled cyan when this row feeds the widget.
class _SelectionDot extends StatelessWidget {
  const _SelectionDot({required this.isSelected});

  final bool isSelected;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 20,
      height: 20,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        border: Border.all(
          color: isSelected ? AppColors.cyan : AppColors.textMuted,
          width: 2,
        ),
      ),
      alignment: Alignment.center,
      child: AnimatedScale(
        scale: isSelected ? 1 : 0,
        duration: const Duration(milliseconds: 150),
        curve: Curves.easeOut,
        child: Container(
          width: 8,
          height: 8,
          decoration: const BoxDecoration(
            color: AppColors.cyan,
            shape: BoxShape.circle,
          ),
        ),
      ),
    );
  }
}
