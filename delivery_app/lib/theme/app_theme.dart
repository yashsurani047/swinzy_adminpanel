import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class AppTheme {
  // Brand colors: Yellow, Black, and White
  static const Color primary = Color(
    0xFFFFB800,
  ); // Vibrant delivery yellow / gold
  static const Color primaryDark = Color(0xFFD97706); // Deep amber gold
  static const Color primaryLight = Color(0xFFFEF3C7); // Soft warm yellow tint
  static const Color primaryContainer = Color(0xFFFFFBEB);

  // Black & Dark tones
  static const Color black = Color(0xFF111827); // Jet Black / Obsidian
  static const Color blackDark = Color(0xFF09090B); // Pitch Black
  static const Color surfaceDark = Color(0xFF18181B);

  // Status colors
  static const Color success = Color(0xFF10B981);
  static const Color successDark = Color(0xFF047857);
  static const Color successLight = Color(0xFFECFDF5);

  static const Color warning = Color(0xFFF59E0B);
  static const Color warningLight = Color(0xFFFEF3C7);

  static const Color danger = Color(0xFFEF4444);
  static const Color dangerLight = Color(0xFFFEF2F2);

  // Surfaces & Background
  static const Color background = Color(0xFFF8FAFC);
  static const Color surface = Colors.white;
  static const Color border = Color(0xFFE2E8F0);

  // Text colors
  static const Color textPrimary = Color(0xFF111827); // Jet Black
  static const Color textSecondary = Color(0xFF64748B);
  static const Color textMuted = Color(0xFF94A3B8);
  static const Color textOnYellow = Color(0xFF000000); // Sharp Black on Yellow

  static TextStyle lato({
    double fontSize = 14,
    FontWeight fontWeight = FontWeight.normal,
    Color color = textPrimary,
    double? height,
    double? letterSpacing,
  }) {
    return GoogleFonts.lato(
      fontSize: fontSize,
      fontWeight: fontWeight,
      color: color,
      height: height,
      letterSpacing: letterSpacing,
    );
  }

  static ThemeData get lightTheme {
    return ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(
        seedColor: primary,
        primary: primary,
        onPrimary: Colors.black,
        secondary: black,
        onSecondary: Colors.white,
        surface: surface,
        onSurface: textPrimary,
        brightness: Brightness.light,
      ),
      scaffoldBackgroundColor: background,
      appBarTheme: const AppBarTheme(
        backgroundColor: Colors.white,
        elevation: 0.5,
        surfaceTintColor: Colors.transparent,
        iconTheme: IconThemeData(color: textPrimary),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: primary,
          foregroundColor: Colors.black,
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
          textStyle: GoogleFonts.lato(
            fontWeight: FontWeight.w900,
            fontSize: 14,
          ),
        ),
      ),
      textTheme: GoogleFonts.latoTextTheme(),
    );
  }
}
