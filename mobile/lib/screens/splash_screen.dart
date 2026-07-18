import 'package:flutter/material.dart';

import '../config/theme.dart';

class SplashScreen extends StatelessWidget {
  const SplashScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.ivory,
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text('Craft & Contour', style: Theme.of(context).textTheme.displayMedium),
            const SizedBox(height: 24),
            const CircularProgressIndicator(color: AppColors.matteGold),
          ],
        ),
      ),
    );
  }
}
