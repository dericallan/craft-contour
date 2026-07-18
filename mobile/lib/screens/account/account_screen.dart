import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../providers/auth_provider.dart';
import '../../providers/cart_provider.dart';
import '../auth/login_screen.dart';
import '../auth/register_screen.dart';

class AccountScreen extends StatelessWidget {
  const AccountScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();

    return Scaffold(
      appBar: AppBar(title: const Text('Account')),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: auth.isAuthenticated ? _buildSignedIn(context, auth) : _buildSignedOut(context),
      ),
    );
  }

  Widget _buildSignedIn(BuildContext context, AuthProvider auth) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(auth.user!.fullName ?? auth.user!.email, style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 4),
        Text(auth.user!.email, style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 24),
        OutlinedButton(
          onPressed: () async {
            await auth.logout();
            if (context.mounted) {
              context.read<CartProvider>().clearLocal();
            }
          },
          child: const Text('Log out'),
        ),
      ],
    );
  }

  Widget _buildSignedOut(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        const Text('Log in to view your account, orders, and appointments.'),
        const SizedBox(height: 16),
        ElevatedButton(
          onPressed: () {
            Navigator.of(context).push(MaterialPageRoute(builder: (_) => const LoginScreen()));
          },
          child: const Text('Log in'),
        ),
        const SizedBox(height: 8),
        OutlinedButton(
          onPressed: () {
            Navigator.of(context).push(MaterialPageRoute(builder: (_) => const RegisterScreen()));
          },
          child: const Text('Register'),
        ),
      ],
    );
  }
}
