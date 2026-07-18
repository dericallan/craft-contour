import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

/// Brand palette — see docs/BrandGuide.md. Accent colors (dustyRose, sageGreen,
/// matteGold) are for emphasis only, not base UI color.
class AppColors {
  static const ivory = Color(0xFFFAF7F2);
  static const warmBeige = Color(0xFFEDE3D3);
  static const dustyRose = Color(0xFFC9A0A0);
  static const sageGreen = Color(0xFFA3B18A);
  static const matteGold = Color(0xFFB7975A);
  static const charcoal = Color(0xFF2B2A28);
}

class AppTheme {
  static ThemeData get light {
    final textTheme = TextTheme(
      displayLarge: GoogleFonts.playfairDisplay(fontSize: 32, color: AppColors.charcoal),
      displayMedium: GoogleFonts.playfairDisplay(fontSize: 26, color: AppColors.charcoal),
      titleLarge: GoogleFonts.playfairDisplay(fontSize: 20, color: AppColors.charcoal),
      bodyLarge: GoogleFonts.poppins(fontSize: 16, color: AppColors.charcoal),
      bodyMedium: GoogleFonts.poppins(fontSize: 14, color: AppColors.charcoal),
      labelLarge: GoogleFonts.poppins(fontSize: 14, color: AppColors.charcoal),
    );

    return ThemeData(
      useMaterial3: true,
      scaffoldBackgroundColor: AppColors.ivory,
      colorScheme: ColorScheme.fromSeed(
        seedColor: AppColors.matteGold,
        primary: AppColors.charcoal,
        secondary: AppColors.matteGold,
        surface: AppColors.ivory,
        error: AppColors.dustyRose,
      ),
      textTheme: textTheme,
      appBarTheme: AppBarTheme(
        backgroundColor: AppColors.ivory,
        foregroundColor: AppColors.charcoal,
        elevation: 0,
        titleTextStyle: GoogleFonts.playfairDisplay(fontSize: 20, color: AppColors.charcoal),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: AppColors.charcoal,
          foregroundColor: AppColors.ivory,
          minimumSize: const Size.fromHeight(48),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(4)),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Colors.white,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(4),
          borderSide: const BorderSide(color: AppColors.warmBeige),
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
      ),
      bottomNavigationBarTheme: const BottomNavigationBarThemeData(
        backgroundColor: Colors.white,
        selectedItemColor: AppColors.matteGold,
        unselectedItemColor: AppColors.charcoal,
      ),
    );
  }
}
