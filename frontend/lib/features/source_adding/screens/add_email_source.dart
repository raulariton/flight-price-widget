import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_flight_widget/providers/source_email_provider.dart';
import 'package:provider/provider.dart';

import '../../../theme/app_theme.dart';
import '../../../widgets/section_label.dart';

class AddEmailSourceScreen extends StatelessWidget {
  const AddEmailSourceScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<SourceEmailProvider>();
    final emailAddress = provider.emailAddress;

    return Scaffold(
      appBar: AppBar(title: const Text('Add source')),
      body: provider.loading
          ? const Center(child: CircularProgressIndicator())
          : provider.error || emailAddress == null
          ? const _ErrorState()
          : ListView(
              padding: const EdgeInsets.only(bottom: AppSpacing.xxl),
              children: [
                const _Intro(),
                const SectionLabel('Your forwarding address'),
                Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.margin,
                  ),
                  child: EmailCopyField(emailAddress: emailAddress),
                ),
                const SectionLabel('How it works'),
                const Padding(
                  padding: EdgeInsets.symmetric(horizontal: AppSpacing.margin),
                  child: _Steps(),
                ),
              ],
            ),
    );
  }
}

class _Intro extends StatelessWidget {
  const _Intro();

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;

    return Padding(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.margin,
        AppSpacing.sm,
        AppSpacing.margin,
        0,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Track flights from your inbox', style: textTheme.headlineMedium),
          const SizedBox(height: AppSpacing.sm),
          Text(
            'Forward your Google Flights price alert emails to your personal '
            'address. Routes, flights and price changes are picked up '
            'automatically.',
            style: textTheme.bodyLarge?.copyWith(
              color: AppColors.textSecondary,
            ),
          ),
        ],
      ),
    );
  }
}

class _Steps extends StatelessWidget {
  const _Steps();

  static const _steps = [
    (
      'Create a price alert',
      'Track any route in Google Flights and turn on price alerts.',
    ),
    (
      'Forward the alert emails',
      'Add a forwarding rule in your inbox that sends Google Flights '
          'emails to the address above.',
    ),
    (
      'Watch the price',
      'New fares appear in the app and on your home screen widget.',
    ),
  ];

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: level1Decoration(),
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.lg),
        child: Column(
          children: [
            for (final (i, (title, body)) in _steps.indexed)
              _Step(
                number: i + 1,
                title: title,
                body: body,
                isLast: i == _steps.length - 1,
              ),
          ],
        ),
      ),
    );
  }
}

/// One numbered waypoint; non-final steps draw a connector to the next.
class _Step extends StatelessWidget {
  const _Step({
    required this.number,
    required this.title,
    required this.body,
    required this.isLast,
  });

  final int number;
  final String title;
  final String body;
  final bool isLast;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;

    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Column(
            children: [
              Container(
                width: 28,
                height: 28,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: AppColors.surface2,
                  border: Border.all(
                    color: AppColors.cyan.withValues(alpha: 0.6),
                    width: 2,
                  ),
                ),
                child: Text(
                  '$number',
                  style: AppTextStyles.code(color: AppColors.cyan, fontSize: 12)
                      .copyWith(fontWeight: FontWeight.w700, letterSpacing: 0),
                ),
              ),
              if (!isLast)
                Expanded(
                  child: Container(
                    width: 2,
                    margin: const EdgeInsets.symmetric(
                      vertical: AppSpacing.xs,
                    ),
                    color: AppColors.border,
                  ),
                ),
            ],
          ),
          const SizedBox(width: AppSpacing.md),
          Expanded(
            child: Padding(
              padding: EdgeInsets.only(
                top: AppSpacing.xs,
                bottom: isLast ? 0 : AppSpacing.lg,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: textTheme.titleSmall),
                  const SizedBox(height: AppSpacing.xs),
                  Text(
                    body,
                    style: textTheme.bodyMedium?.copyWith(
                      color: AppColors.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ErrorState extends StatelessWidget {
  const _ErrorState();

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;

    return Center(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: AppSpacing.xl),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(
              Icons.cloud_off_outlined,
              size: 48,
              color: AppColors.alert,
            ),
            const SizedBox(height: AppSpacing.lg),
            Text(
              'Couldn’t load your forwarding address',
              style: textTheme.headlineSmall,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: AppSpacing.sm),
            Text(
              'Check your connection, then go back and open this screen '
              'again.',
              style: textTheme.bodyMedium?.copyWith(
                color: AppColors.textSecondary,
              ),
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }
}

class EmailCopyField extends StatelessWidget {
  const EmailCopyField({super.key, required this.emailAddress});
  final String emailAddress;

  void _copyToClipboard(BuildContext context) {
    Clipboard.setData(ClipboardData(text: emailAddress));
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Email copied to clipboard'),
        duration: Duration(seconds: 2),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: level1Decoration(radius: AppRadii.control),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SelectableText(
            emailAddress,
            style: AppTextStyles.code(color: AppColors.cyan, fontSize: 14),
          ),
          const SizedBox(height: AppSpacing.md),
          FilledButton.icon(
            onPressed: () => _copyToClipboard(context),
            icon: const Icon(Icons.copy_rounded, size: 18),
            label: const Text('Copy address'),
          ),
        ],
      ),
    );
  }
}
