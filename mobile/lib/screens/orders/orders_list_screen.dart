import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../config/theme.dart';
import '../../models/order.dart';
import '../../providers/auth_provider.dart';
import '../../services/api_client.dart';
import '../../services/order_service.dart';
import '../../utils/currency.dart';
import '../auth/login_screen.dart';
import 'order_detail_screen.dart';

class OrdersListScreen extends StatefulWidget {
  const OrdersListScreen({super.key});

  @override
  State<OrdersListScreen> createState() => _OrdersListScreenState();
}

class _OrdersListScreenState extends State<OrdersListScreen> {
  List<Order> _orders = [];
  bool _isLoading = true;
  String? _error;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (context.read<AuthProvider>().isAuthenticated) {
      _load();
    } else {
      _isLoading = false;
    }
  }

  Future<void> _load() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });
    try {
      final auth = context.read<AuthProvider>();
      final result = await auth.authorizedRequest((token) => OrderService.listOrders(token: token));
      if (!mounted) return;
      setState(() => _orders = result.items);
    } on ApiException catch (err) {
      if (!mounted) return;
      setState(() => _error = err.message);
    } catch (_) {
      if (!mounted) return;
      setState(() => _error = 'Failed to load orders.');
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();

    return Scaffold(
      appBar: AppBar(title: const Text('Orders')),
      body: !auth.isAuthenticated
          ? Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Text('Log in to see your orders.'),
                  const SizedBox(height: 12),
                  ElevatedButton(
                    onPressed: () async {
                      await Navigator.of(context)
                          .push(MaterialPageRoute(builder: (_) => const LoginScreen()));
                      if (mounted && context.read<AuthProvider>().isAuthenticated) {
                        _load();
                      }
                    },
                    child: const Text('Log in'),
                  ),
                ],
              ),
            )
          : _isLoading
              ? const Center(child: CircularProgressIndicator(color: AppColors.matteGold))
              : _error != null
                  ? Center(child: Text(_error!))
                  : _orders.isEmpty
                      ? const Center(child: Text('You have no orders yet.'))
                      : RefreshIndicator(
                          onRefresh: _load,
                          child: ListView.separated(
                            padding: const EdgeInsets.all(16),
                            itemCount: _orders.length,
                            separatorBuilder: (_, __) => const Divider(),
                            itemBuilder: (context, index) {
                              final order = _orders[index];
                              return ListTile(
                                contentPadding: EdgeInsets.zero,
                                title: Text('Order #${order.id.substring(0, 8)}'),
                                subtitle: Text('${order.status} · ${formatCurrency(order.total)}'),
                                trailing: const Icon(Icons.chevron_right),
                                onTap: () {
                                  Navigator.of(context).push(
                                    MaterialPageRoute(
                                      builder: (_) => OrderDetailScreen(orderId: order.id),
                                    ),
                                  );
                                },
                              );
                            },
                          ),
                        ),
    );
  }
}
