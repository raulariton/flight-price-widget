import 'package:flutter/material.dart';

import '../theme/app_theme.dart';

/// `OTP → LHR` in JetBrains Mono, with a dimmed arrow.
class RouteCodes extends StatelessWidget {
  const RouteCodes({
    super.key,
    required this.origin,
    required this.destination,
    this.fontSize = 15,
    this.color = AppColors.textPrimary,
  });

  final String origin;
  final String destination;
  final double fontSize;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final style = AppTextStyles.code(
      color: color,
      fontSize: fontSize,
    ).copyWith(fontWeight: FontWeight.w700);

    return Text.rich(
      TextSpan(
        style: style,
        children: [
          TextSpan(text: origin),
          TextSpan(
            text: ' → ',
            style: style.copyWith(color: AppColors.textMuted),
          ),
          TextSpan(text: destination),
        ],
      ),
      semanticsLabel: '$origin to $destination',
    );
  }
}
