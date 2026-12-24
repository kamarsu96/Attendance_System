import 'package:flutter/material.dart';

/// WORKORA colours (Soft Sage theme). Same values as apps/web/tailwind.config.js.
abstract final class WorkoraColors {
  static const primary = Color(0xFF668477);
  static const primaryHover = Color(0xFF506F62);
  static const primaryTint = Color(0xFFE6ECE9);
  static const navy = Color(0xFF202C39);
  static const canvas = Color(0xFFF7F8F5);
  static const surface = Color(0xFFFFFFFF);
  static const subtle = Color(0xFFF8FAFC);
  static const text = Color(0xFF172033);
  static const textSecondary = Color(0xFF64748B);
  static const border = Color(0xFFE2E8F0);
  static const borderStrong = Color(0xFFCBD5E1);
  static const success = Color(0xFF16A36A);
  static const onSuccess = Color(0xFF282828);
  static const successTint = Color(0xFFE8F7F0);
  static const danger = Color(0xFFDC4545);
  static const dangerTint = Color(0xFFFDECEC);
  static const onDangerTint = Color(0xFF910717);
  static const warning = Color(0xFFE99A22);
  static const info = Color(0xFF3478F6);
  static const sky = Color(0xFF63B3ED);
  static const teal = Color(0xFF14B8A6);
}

final workoraTheme = ThemeData(
  useMaterial3: true,
  colorScheme: ColorScheme.fromSeed(
    seedColor: WorkoraColors.primary,
    primary: WorkoraColors.primary,
    onPrimary: Colors.white,
    surface: WorkoraColors.surface,
    onSurface: WorkoraColors.text,
    onSurfaceVariant: WorkoraColors.textSecondary,
    outlineVariant: WorkoraColors.border,
    error: WorkoraColors.danger,
  ),
  scaffoldBackgroundColor: WorkoraColors.canvas,
  appBarTheme: const AppBarTheme(backgroundColor: WorkoraColors.navy, foregroundColor: Colors.white),
  cardTheme: const CardThemeData(color: WorkoraColors.surface, surfaceTintColor: Colors.transparent),
  floatingActionButtonTheme: const FloatingActionButtonThemeData(
    backgroundColor: WorkoraColors.primary,
    foregroundColor: Colors.white,
  ),
);
