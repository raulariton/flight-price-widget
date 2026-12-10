import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:package_info_plus/package_info_plus.dart';
import 'package:provider/provider.dart';

import '../../models/currency.dart';
import '../../providers/flight_provider.dart';
import '../../providers/source_email_provider.dart';
import '../../theme/app_theme.dart';
import '../../widgets/section_label.dart';

/// Settings screen — currency selection, widget refresh and app info.
class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  // Fetched once per screen instance (not on every rebuild) and read from
  // pubspec.yaml's `version:` field via the native build metadata Flutter
  // generates at build time (Info.plist on iOS, build.gradle on Android).
  late final Future<PackageInfo> _packageInfoFuture =
      PackageInfo.fromPlatform();

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<FlightProvider>();

    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: ListView(
        padding: const EdgeInsets.only(bottom: AppSpacing.xxl),
        children: [
          const SectionLabel(
            'Display currency',
            padding: EdgeInsets.fromLTRB(
              AppSpacing.margin,
              AppSpacing.sm,
              AppSpacing.margin,
              AppSpacing.sm,
            ),
          ),
          _SettingsGroup(
            child: RadioGroup<Currency>(
              groupValue: provider.currency,
              onChanged: (c) => provider.setCurrency(c!),
              child: Column(
                children: [
                  for (final (i, c) in Currency.values.indexed) ...[
                    if (i > 0) const Divider(),
                    _CurrencyTile(
                      currency: c,
                      rate: provider.rateDescription(
                        Currency.values.firstWhere((o) => o != c),
                        c,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),

          const SectionLabel('Home screen widget'),
          _SettingsGroup(
            child: ListTile(
              leading: const Icon(Icons.refresh),
              title: const Text('Refresh widget now'),
              subtitle: const Text('Push latest data to your home screen'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () async {
                await provider.refreshWidget();
                if (context.mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text('Widget updated'),
                      duration: Duration(seconds: 2),
                    ),
                  );
                }
              },
            ),
          ),

          if (kDebugMode) ...[
            const SectionLabel('Developer'),
            const _SettingsGroup(child: _DebugAliasSetting()),
          ],

          const SectionLabel('About'),
          _SettingsGroup(
            child: Column(
              children: [
                FutureBuilder<PackageInfo>(
                  future: _packageInfoFuture,
                  builder: (context, snapshot) {
                    final info = snapshot.data;
                    final versionText = info == null
                        ? 'Loading version…'
                        : 'v${info.version} (build ${info.buildNumber})';
                    return ListTile(
                      leading: const Icon(Icons.info_outline),
                      title: const Text('Flutter Flight Widget'),
                      subtitle: Text(
                        versionText,
                        style: AppTextStyles.code(
                          color: AppColors.textSecondary,
                          fontSize: 12,
                        ),
                      ),
                    );
                  },
                ),
                const Divider(),
                // TODO: Remove or have something like "Sourced from X API"
                const ListTile(
                  leading: Icon(Icons.currency_exchange),
                  title: Text('Exchange rates'),
                  subtitle: Text('Live rates, refreshed every 12 hours'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _DebugAliasSetting extends StatefulWidget {
  const _DebugAliasSetting();

  @override
  State<_DebugAliasSetting> createState() => _DebugAliasSettingState();
}

class _DebugAliasSettingState extends State<_DebugAliasSetting> {
  final _aliasController = TextEditingController();
  bool _saving = false;

  @override
  void dispose() {
    _aliasController.dispose();
    super.dispose();
  }

  Future<void> _applyAlias() async {
    setState(() => _saving = true);
    try {
      await context.read<SourceEmailProvider>().setForwardingAliasId(
        _aliasController.text,
      );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Alias updated; refreshing flights.')),
        );
      }
    } on FormatException catch (error) {
      _showError(error.message);
    } on StateError catch (error) {
      _showError(error.message);
    } on PlatformException catch (error) {
      _showError('Could not save alias: ${error.message ?? error.code}');
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  void _showError(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(
      context,
    ).showSnackBar(SnackBar(content: Text(message)));
  }

  @override
  Widget build(BuildContext context) {
    final sourceEmail = context.watch<SourceEmailProvider>();
    final canApply =
        sourceEmail.emailAddress != null && !sourceEmail.loading && !_saving;

    return Padding(
      padding: const EdgeInsets.all(AppSpacing.lg),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Forwarding alias override',
            style: Theme.of(context).textTheme.titleSmall,
          ),
          const SizedBox(height: AppSpacing.xs),
          Text(
            'Use an existing alias for this app instance. The forwarding '
            'address will be updated and its flights loaded.',
            style: Theme.of(
              context,
            ).textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
          ),
          const SizedBox(height: AppSpacing.md),
          TextField(
            controller: _aliasController,
            enabled: canApply,
            autocorrect: false,
            decoration: InputDecoration(
              labelText: 'Alias ID',
              hintText: '2kvqrap0oz7',
              helperText: sourceEmail.plusAddressingAliasId == null
                  ? 'Load a forwarding address before setting an alias.'
                  : 'Currently using ${sourceEmail.plusAddressingAliasId}',
            ),
          ),
          const SizedBox(height: AppSpacing.md),
          FilledButton(
            onPressed: canApply ? _applyAlias : null,
            child: _saving
                ? const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Text('Use alias'),
          ),
        ],
      ),
    );
  }
}

class _CurrencyTile extends StatelessWidget {
  const _CurrencyTile({required this.currency, required this.rate});

  final Currency currency;

  /// Exchange rate into [currency], or null while it's loading.
  final String? rate;

  @override
  Widget build(BuildContext context) {
    return RadioListTile<Currency>(
      value: currency,
      controlAffinity: ListTileControlAffinity.trailing,
      title: Row(
        children: [
          Text(currency.code, style: AppTextStyles.code(fontSize: 15)),
          const SizedBox(width: AppSpacing.sm),
          Text(
            currency.symbol,
            style: Theme.of(
              context,
            ).textTheme.bodyMedium?.copyWith(color: AppColors.textMuted),
          ),
        ],
      ),
      subtitle: Text(
        rate ?? 'Rate unavailable',
        style: AppTextStyles.code(
          color: rate == null ? AppColors.textMuted : AppColors.textSecondary,
          fontSize: 12,
        ),
      ),
    );
  }
}

/// Level 1 container grouping related settings rows.
class _SettingsGroup extends StatelessWidget {
  const _SettingsGroup({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.margin),
      child: DecoratedBox(
        decoration: level1Decoration(),
        child: Material(
          type: MaterialType.transparency,
          borderRadius: BorderRadius.circular(AppRadii.card),
          clipBehavior: Clip.antiAlias,
          child: child,
        ),
      ),
    );
  }
}
