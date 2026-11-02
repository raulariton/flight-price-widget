import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';

import '../../../models/flight.dart';
import '../../../providers/flight_provider.dart';
import '../../../theme/app_theme.dart';
import '../../../widgets/route_codes.dart';

/// A card that mimics the home screen widget appearance so the user can see
/// roughly what will appear on their home screen.
class WidgetPreviewCard extends StatelessWidget {
  const WidgetPreviewCard({super.key, required this.flight});
  final Flight flight;

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<FlightProvider>();
    final textTheme = Theme.of(context).textTheme;
    final priceText = provider.formatPrice(flight);
    final dateText = DateFormat(
      'EEE, MMM d, yyyy',
    ).format(DateTime.parse(flight.departureDate));

    // Level 2 surface: console-edge cyan top stroke + ambient drop.
    return Container(
      margin: const EdgeInsets.fromLTRB(
        AppSpacing.margin,
        AppSpacing.sm,
        AppSpacing.margin,
        0,
      ),
      decoration: BoxDecoration(
        color: AppColors.surface2,
        borderRadius: BorderRadius.circular(AppRadii.card),
        boxShadow: const [
          BoxShadow(
            color: Color(0x9902060E),
            offset: Offset(0, 12),
            blurRadius: 32,
            spreadRadius: -4,
          ),
        ],
      ),
      foregroundDecoration: BoxDecoration(
        borderRadius: BorderRadius.circular(AppRadii.card),
        border: Border(
          top: BorderSide(color: AppColors.cyan.withValues(alpha: 0.25)),
        ),
      ),
      padding: const EdgeInsets.all(AppSpacing.lg),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  'WIDGET PREVIEW',
                  style: AppTextStyles.badge(),
                ),
              ),
              const _LiveBadge(),
            ],
          ),
          const SizedBox(height: AppSpacing.lg),
          RouteCodes(
            origin: flight.originCityIataCode,
            destination: flight.destinationCityIataCode,
            fontSize: 22,
          ),
          const SizedBox(height: AppSpacing.xs),
          Text(
            '${flight.flightOperator} · $dateText',
            style: textTheme.bodyMedium?.copyWith(
              color: AppColors.textSecondary,
            ),
          ),
          const SizedBox(height: AppSpacing.lg),
          Text(priceText, style: AppTextStyles.priceHero()),
          const SizedBox(height: AppSpacing.xs),
          Text(
            'Current fare · ${provider.currency.code}',
            style: textTheme.bodySmall?.copyWith(color: AppColors.textMuted),
          ),
        ],
      ),
    );
  }
}

/// "LIVE" pill with a cyan beacon dot, signalling active tracking.
class _LiveBadge extends StatelessWidget {
  const _LiveBadge();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.sm,
        vertical: AppSpacing.xs,
      ),
      decoration: BoxDecoration(
        color: AppColors.cyan.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: AppColors.cyan.withValues(alpha: 0.5)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 6,
            height: 6,
            decoration: BoxDecoration(
              color: AppColors.cyan,
              shape: BoxShape.circle,
              boxShadow: [
                BoxShadow(
                  color: AppColors.cyan.withValues(alpha: 0.6),
                  blurRadius: 6,
                ),
              ],
            ),
          ),
          const SizedBox(width: 6),
          Text('LIVE', style: AppTextStyles.badge(color: AppColors.cyan)),
        ],
      ),
    );
  }
}
