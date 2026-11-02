import 'package:flutter/material.dart';
import 'package:flutter_flight_widget/features/source_adding/screens/add_email_source.dart';
import 'package:provider/provider.dart';

import '../../../providers/flight_provider.dart';
import '../../../theme/app_theme.dart';
import '../../../widgets/section_label.dart';
import '../../settings/settings_screen.dart';
import '../widgets/flight_list_item.dart';
import '../widgets/widget_preview_card.dart';

/// Main screen: list of trackable flights with selection and widget controls.
class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    // TODO: Simplify context providing
    final provider = context.watch<FlightProvider>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Flight Tracker'),
        actions: [
          IconButton(
            tooltip: 'Add source',
            icon: const Icon(Icons.add),
            onPressed: () => _openAddSource(context),
          ),
          IconButton(
            tooltip: 'Settings',
            icon: const Icon(Icons.settings_outlined),
            onPressed: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => const SettingsScreen()),
            ),
          ),
          const SizedBox(width: AppSpacing.xs),
        ],
      ),
      // Keep the app bar visible while flights load, so the screen
      // doesn't jump-cut once they arrive.
      body: provider.loading
          ? const Center(child: CircularProgressIndicator())
          : provider.flights.isEmpty
          ? const _EmptyState()
          : ListView(
              padding: const EdgeInsets.only(bottom: AppSpacing.xxl),
              children: [
                if (provider.selectedFlight != null)
                  WidgetPreviewCard(flight: provider.selectedFlight!),
                SectionLabel(
                  'Watchlist',
                  trailing: Text(
                    '${provider.flights.length} '
                    '${provider.flights.length == 1 ? 'FLIGHT' : 'FLIGHTS'}',
                    style: AppTextStyles.badge(color: AppColors.textMuted),
                  ),
                ),
                for (final flight in provider.flights)
                  FlightListItem(
                    flight: flight,
                    isSelected: identical(provider.selectedFlight, flight),
                    currency: provider.currency,
                    price: provider.formatPrice(flight),
                    onTap: () => provider.selectFlight(flight),
                  ),
              ],
            ),
    );
  }
}

void _openAddSource(BuildContext context) {
  Navigator.push(
    context,
    MaterialPageRoute(builder: (_) => const AddEmailSourceScreen()),
  );
}

class _EmptyState extends StatelessWidget {
  const _EmptyState();

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;

    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.xl,
          vertical: AppSpacing.lg,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Concentric radar rings around a plane.
            Container(
              width: 112,
              height: 112,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(color: AppColors.border),
              ),
              alignment: Alignment.center,
              child: Container(
                width: 72,
                height: 72,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: AppColors.surface1,
                  border: Border.all(
                    color: AppColors.cyan.withValues(alpha: 0.5),
                    width: 2,
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: AppColors.cyan.withValues(alpha: 0.18),
                      blurRadius: 20,
                    ),
                  ],
                ),
                child: const Icon(
                  Icons.flight_takeoff,
                  size: 32,
                  color: AppColors.cyan,
                ),
              ),
            ),
            const SizedBox(height: AppSpacing.xl),
            Text(
              'No flights tracked yet',
              style: textTheme.headlineSmall,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: AppSpacing.sm),
            Text(
              'Forward your Google Flights price alerts to the app and '
              'your flights will show up here, ready for the home screen '
              'widget.',
              style: textTheme.bodyMedium?.copyWith(
                color: AppColors.textSecondary,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: AppSpacing.xl),
            FilledButton.icon(
              onPressed: () => _openAddSource(context),
              icon: const Icon(Icons.add),
              label: const Text('Add source'),
            ),
          ],
        ),
      ),
    );
  }
}
