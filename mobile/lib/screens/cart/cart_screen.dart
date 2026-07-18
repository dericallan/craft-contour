import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../config/theme.dart';
import '../../models/cart.dart';
import '../../providers/auth_provider.dart';
import '../../providers/cart_provider.dart';
import '../../utils/currency.dart';
import '../auth/login_screen.dart';
import '../checkout/checkout_screen.dart';

class CartScreen extends StatelessWidget {
  const CartScreen({super.key});

  Future<void> _goToCheckout(BuildContext context) async {
    final auth = context.read<AuthProvider>();
    if (!auth.isAuthenticated) {
      await Navigator.of(context).push(MaterialPageRoute(builder: (_) => const LoginScreen()));
      if (!context.mounted || !context.read<AuthProvider>().isAuthenticated) return;
    }
    if (!context.mounted) return;
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => const CheckoutScreen()));
  }

  @override
  Widget build(BuildContext context) {
    final cartProvider = context.watch<CartProvider>();
    final cart = cartProvider.cart;

    return Scaffold(
      appBar: AppBar(title: const Text('Cart')),
      body: cartProvider.isLoading
          ? const Center(child: CircularProgressIndicator(color: AppColors.matteGold))
          : (cart == null || cart.items.isEmpty)
              ? const Center(child: Text('Your cart is empty.'))
              : ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    for (final item in cart.items) _CartItemTile(item: item),
                    const Divider(),
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text('Subtotal', style: Theme.of(context).textTheme.titleLarge),
                          Text(formatCurrency(cart.subtotal), style: Theme.of(context).textTheme.titleLarge),
                        ],
                      ),
                    ),
                    ElevatedButton(
                      onPressed: () => _goToCheckout(context),
                      child: const Text('Proceed to checkout'),
                    ),
                  ],
                ),
    );
  }
}

class _CartItemTile extends StatelessWidget {
  final CartItem item;

  const _CartItemTile({required this.item});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(item.productName, style: Theme.of(context).textTheme.bodyLarge),
                Text(formatCurrency(item.unitPrice), style: Theme.of(context).textTheme.bodyMedium),
              ],
            ),
          ),
          IconButton(
            icon: const Icon(Icons.remove_circle_outline),
            onPressed: item.quantity > 1
                ? () => context
                    .read<CartProvider>()
                    .updateItem(context.read<AuthProvider>(), itemId: item.id, quantity: item.quantity - 1)
                : null,
          ),
          Text('${item.quantity}'),
          IconButton(
            icon: const Icon(Icons.add_circle_outline),
            onPressed: () => context
                .read<CartProvider>()
                .updateItem(context.read<AuthProvider>(), itemId: item.id, quantity: item.quantity + 1),
          ),
          IconButton(
            icon: const Icon(Icons.delete_outline, color: AppColors.dustyRose),
            onPressed: () => context.read<CartProvider>().removeItem(context.read<AuthProvider>(), itemId: item.id),
          ),
        ],
      ),
    );
  }
}
