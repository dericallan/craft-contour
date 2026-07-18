import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../config/theme.dart';
import '../../models/order.dart';
import '../../providers/auth_provider.dart';
import '../../services/api_client.dart';
import '../../services/order_service.dart';
import '../../utils/currency.dart';

class OrderDetailScreen extends StatefulWidget {
  final String orderId;

  const OrderDetailScreen({super.key, required this.orderId});

  @override
  State<OrderDetailScreen> createState() => _OrderDetailScreenState();
}

class _OrderDetailScreenState extends State<OrderDetailScreen> {
  Order? _order;
  bool _isLoading = true;
  bool _isCancelling = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });
    try {
      final auth = context.read<AuthProvider>();
      final order = await auth.authorizedRequest(
        (token) => OrderService.getOrder(token: token, orderId: widget.orderId),
      );
      if (!mounted) return;
      setState(() => _order = order);
    } on ApiException catch (err) {
      if (!mounted) return;
      setState(() => _error = err.message);
    } catch (_) {
      if (!mounted) return;
      setState(() => _error = 'Failed to load order.');
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _cancelOrder() async {
    setState(() => _isCancelling = true);
    try {
      final auth = context.read<AuthProvider>();
      final order = await auth.authorizedRequest(
        (token) => OrderService.cancelOrder(token: token, orderId: widget.orderId),
      );
      if (!mounted) return;
      setState(() => _order = order);
    } on ApiException catch (err) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err.message)));
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Unable to cancel order.')));
    } finally {
      if (mounted) setState(() => _isCancelling = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final order = _order;
    return Scaffold(
      appBar: AppBar(title: Text(order != null ? 'Order #${order.id.substring(0, 8)}' : 'Order')),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: AppColors.matteGold))
          : _error != null
              ? Center(child: Text(_error!))
              : order == null
                  ? const SizedBox.shrink()
                  : ListView(
                      padding: const EdgeInsets.all(16),
                      children: [
                        Text('Status: ${order.status}', style: Theme.of(context).textTheme.titleLarge),
                        const SizedBox(height: 16),
                        for (final item in order.items)
                          Padding(
                            padding: const EdgeInsets.symmetric(vertical: 4),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Expanded(child: Text('${item.productName} × ${item.quantity}')),
                                Text(formatCurrency(item.unitPrice * item.quantity)),
                              ],
                            ),
                          ),
                        const Divider(height: 32),
                        _totalRow('Subtotal', order.subtotal),
                        _totalRow('Discount', -order.discountTotal),
                        _totalRow('Shipping', order.shippingTotal),
                        _totalRow('Total', order.total, isBold: true),
                        const SizedBox(height: 24),
                        Text('Shipping to', style: Theme.of(context).textTheme.titleLarge),
                        const SizedBox(height: 8),
                        Text(order.shippingAddress.line1),
                        if (order.shippingAddress.line2 != null) Text(order.shippingAddress.line2!),
                        Text(
                          '${order.shippingAddress.city}, ${order.shippingAddress.region} ${order.shippingAddress.postalCode}',
                        ),
                        Text(order.shippingAddress.country),
                        if (order.trackingNumber != null) ...[
                          const SizedBox(height: 16),
                          Text('Tracking: ${order.trackingNumber}'),
                        ],
                        if (order.status == 'pending' || order.status == 'paid') ...[
                          const SizedBox(height: 24),
                          OutlinedButton(
                            onPressed: _isCancelling ? null : _cancelOrder,
                            child: Text(_isCancelling ? 'Cancelling...' : 'Cancel order'),
                          ),
                        ],
                      ],
                    ),
    );
  }

  Widget _totalRow(String label, double amount, {bool isBold = false}) {
    final style = isBold
        ? const TextStyle(fontWeight: FontWeight.bold)
        : const TextStyle(fontWeight: FontWeight.normal);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: style),
          Text(formatCurrency(amount), style: style),
        ],
      ),
    );
  }
}
