import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

/// FarePulse design tokens — see DESIGN.md.
abstract final class AppColors {
  // Neutrals
  static const canvas = Color(0xFF0B111E); // Level 0 — Midnight Slate
  static const surface1 = Color(0xFF131B2E); // cards, list rows
  static const surface2 = Color(0xFF1D283F); // nested segments, inputs
  static const border = Color(0xFF263553);
  static const textPrimary = Color(0xFFF0F4FC);
  static const textSecondary = Color(0xFF8FA0BC);
  static const textMuted = Color(0xFF536585);

  // Accents
  static const cyan = Color(0xFF00E5FF); // Aero Cyan — primary
  static const cyanPressed = Color(0xFF00B8D4);
  static const emerald = Color(0xFF00E676); // Pulse Emerald — price drops
  static const blue = Color(0xFF2979FF); // Stratosphere Blue — info
  static const alert = Color(0xFFFF3B30); // fare surge / errors
}

/// Spacing scale (4px rhythm).
abstract final class AppSpacing {
  static const xs = 4.0;
  static const sm = 8.0;
  static const md = 14.0;
  static const lg = 20.0;
  static const xl = 28.0;
  static const xxl = 40.0;

  /// Mobile screen margin.
  static const margin = 16.0;
}

/// Corner radii: cards 16, buttons/inputs 12, base 8, badges are pills.
abstract final class AppRadii {
  static const base = 8.0;
  static const control = 12.0;
  static const card = 16.0;
  static const sheet = 24.0;
}

/// Text styles that sit outside the Material type ramp.
abstract final class AppTextStyles {
  static const _tabular = [FontFeature.tabularFigures()];

  static TextStyle priceHero({Color color = AppColors.textPrimary}) =>
      GoogleFonts.spaceGrotesk(
        fontSize: 36,
        height: 40 / 36,
        fontWeight: FontWeight.w700,
        letterSpacing: -0.03 * 36,
        color: color,
        fontFeatures: _tabular,
      );

  static TextStyle priceCard({Color color = AppColors.textPrimary}) =>
      GoogleFonts.spaceGrotesk(
        fontSize: 20,
        height: 24 / 20,
        fontWeight: FontWeight.w700,
        letterSpacing: -0.02 * 20,
        color: color,
        fontFeatures: _tabular,
      );

  /// IATA codes, flight numbers, times.
  static TextStyle code({
    Color color = AppColors.textPrimary,
    double fontSize = 13,
  }) => GoogleFonts.jetBrainsMono(
    fontSize: fontSize,
    fontWeight: FontWeight.w500,
    letterSpacing: 0.06 * fontSize,
    color: color,
    fontFeatures: _tabular,
  );

  /// Section labels and status badges.
  static TextStyle badge({Color color = AppColors.textSecondary}) =>
      GoogleFonts.jetBrainsMono(
        fontSize: 11,
        height: 14 / 11,
        fontWeight: FontWeight.w600,
        letterSpacing: 0.04 * 11 + 0.6,
        color: color,
      );
}

/// Level 1 surface: card fill with a 1px hairline border, no shadow.
BoxDecoration level1Decoration({
  double radius = AppRadii.card,
  Color? borderColor,
  Color color = AppColors.surface1,
}) => BoxDecoration(
  color: color,
  borderRadius: BorderRadius.circular(radius),
  border: Border.all(
    color: borderColor ?? AppColors.border.withValues(alpha: 0.7),
  ),
);

/// The app is dark-only by design (avionics-style low-glare UI).
ThemeData buildAppTheme() {
  const colorScheme = ColorScheme.dark(
    primary: AppColors.cyan,
    onPrimary: AppColors.canvas,
    primaryContainer: Color(0xFF0F3442),
    onPrimaryContainer: AppColors.cyan,
    secondary: AppColors.emerald,
    onSecondary: AppColors.canvas,
    tertiary: AppColors.blue,
    onTertiary: AppColors.textPrimary,
    error: AppColors.alert,
    onError: AppColors.textPrimary,
    surface: AppColors.canvas,
    onSurface: AppColors.textPrimary,
    onSurfaceVariant: AppColors.textSecondary,
    surfaceContainerLowest: AppColors.canvas,
    surfaceContainerLow: AppColors.surface1,
    surfaceContainer: AppColors.surface1,
    surfaceContainerHigh: AppColors.surface2,
    surfaceContainerHighest: AppColors.surface2,
    outline: AppColors.border,
    outlineVariant: AppColors.border,
  );

  final base = ThemeData(useMaterial3: true, colorScheme: colorScheme);
  final body = GoogleFonts.hankenGroteskTextTheme(base.textTheme);
  final headline = GoogleFonts.spaceGroteskTextTheme(base.textTheme);

  TextStyle? untracked(TextStyle? style) => style?.copyWith(letterSpacing: 0);

  final textTheme = body
      .copyWith(
        bodyLarge: untracked(body.bodyLarge),
        bodyMedium: untracked(body.bodyMedium),
        bodySmall: untracked(body.bodySmall),
        labelLarge: untracked(body.labelLarge),
        displayLarge: headline.displayLarge,
        displayMedium: headline.displayMedium,
        displaySmall: headline.displaySmall,
        headlineLarge: headline.headlineLarge?.copyWith(
          fontSize: 28,
          fontWeight: FontWeight.w600,
          letterSpacing: -0.02 * 28,
        ),
        headlineMedium: headline.headlineMedium?.copyWith(
          fontSize: 22,
          fontWeight: FontWeight.w600,
          letterSpacing: -0.01 * 22,
        ),
        headlineSmall: headline.headlineSmall?.copyWith(
          fontSize: 20,
          fontWeight: FontWeight.w600,
          letterSpacing: -0.01 * 20,
        ),
        titleLarge: headline.titleLarge?.copyWith(
          fontSize: 20,
          fontWeight: FontWeight.w600,
        ),
        titleMedium: body.titleMedium?.copyWith(
          fontSize: 17,
          fontWeight: FontWeight.w600,
          letterSpacing: 0,
        ),
        titleSmall: body.titleSmall?.copyWith(
          fontSize: 15,
          fontWeight: FontWeight.w600,
          letterSpacing: 0,
        ),
      )
      .apply(
        bodyColor: AppColors.textPrimary,
        displayColor: AppColors.textPrimary,
      );

  final controlShape = RoundedRectangleBorder(
    borderRadius: BorderRadius.circular(AppRadii.control),
  );

  return base.copyWith(
    scaffoldBackgroundColor: AppColors.canvas,
    textTheme: textTheme,
    appBarTheme: AppBarTheme(
      backgroundColor: AppColors.canvas,
      surfaceTintColor: Colors.transparent,
      scrolledUnderElevation: 0,
      centerTitle: false,
      foregroundColor: AppColors.textPrimary,
      titleTextStyle: textTheme.headlineSmall,
      actionsIconTheme: const IconThemeData(color: AppColors.textSecondary),
    ),
    iconTheme: const IconThemeData(color: AppColors.textSecondary),
    dividerTheme: DividerThemeData(
      color: AppColors.border.withValues(alpha: 0.4),
      thickness: 1,
      space: 1,
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: AppColors.cyan,
        foregroundColor: AppColors.canvas,
        minimumSize: const Size(44, 48),
        shape: controlShape,
        textStyle: textTheme.titleSmall,
      ).copyWith(
        overlayColor: const WidgetStatePropertyAll(Colors.transparent),
        backgroundColor: WidgetStateProperty.resolveWith(
          (states) => states.contains(WidgetState.pressed)
              ? AppColors.cyanPressed
              : AppColors.cyan,
        ),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        backgroundColor: AppColors.surface2,
        foregroundColor: AppColors.cyan,
        side: const BorderSide(color: AppColors.border),
        minimumSize: const Size(44, 44),
        shape: controlShape,
        textStyle: textTheme.titleSmall,
      ),
    ),
    radioTheme: RadioThemeData(
      fillColor: WidgetStateProperty.resolveWith(
        (states) => states.contains(WidgetState.selected)
            ? AppColors.cyan
            : AppColors.textMuted,
      ),
    ),
    listTileTheme: ListTileThemeData(
      iconColor: AppColors.textSecondary,
      titleTextStyle: textTheme.bodyLarge?.copyWith(
        fontWeight: FontWeight.w500,
      ),
      subtitleTextStyle: textTheme.bodyMedium?.copyWith(
        color: AppColors.textSecondary,
      ),
    ),
    progressIndicatorTheme: const ProgressIndicatorThemeData(
      color: AppColors.cyan,
    ),
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: AppColors.surface2,
      contentTextStyle: textTheme.bodyMedium,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadii.control),
        side: BorderSide(color: AppColors.cyan.withValues(alpha: 0.25)),
      ),
    ),
  );
}
