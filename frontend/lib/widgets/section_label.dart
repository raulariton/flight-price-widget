import 'package:flutter/material.dart';

import '../theme/app_theme.dart';

/// Small monospaced uppercase heading used to group content on a screen.
class SectionLabel extends StatelessWidget {
  const SectionLabel(this.text, {super.key, this.trailing, this.padding});

  final String text;

  /// Optional widget aligned to the right (e.g. a count badge).
  final Widget? trailing;

  /// Defaults to the screen margin with 28 above and 8 below.
  final EdgeInsetsGeometry? padding;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding:
          padding ??
          const EdgeInsets.fromLTRB(
            AppSpacing.margin,
            AppSpacing.xl,
            AppSpacing.margin,
            AppSpacing.sm,
          ),
      child: Row(
        children: [
          Expanded(
            child: Text(text.toUpperCase(), style: AppTextStyles.badge()),
          ),
          ?trailing,
        ],
      ),
    );
  }
}
