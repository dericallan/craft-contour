import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../config/theme.dart';
import '../../models/product.dart';
import '../../providers/auth_provider.dart';
import '../../providers/cart_provider.dart';
import '../../services/api_client.dart';
import '../../services/product_service.dart';
import '../../utils/currency.dart';

class ProductDetailScreen extends StatefulWidget {
  final String productId;

  const ProductDetailScreen({super.key, required this.productId});

  @override
  State<ProductDetailScreen> createState() => _ProductDetailScreenState();
}

class _ProductDetailScreenState extends State<ProductDetailScreen> {
  Product? _product;
  bool _isLoading = true;
  String? _error;
  bool _isAddingToCart = false;
  String? _addToCartMessage;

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
      final product = await ProductService.getProduct(widget.productId);
      if (!mounted) return;
      setState(() => _product = product);
    } on ApiException catch (err) {
      if (!mounted) return;
      setState(() => _error = err.message);
    } catch (_) {
      if (!mounted) return;
      setState(() => _error = 'Failed to load product.');
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _addToCart() async {
    final product = _product;
    if (product == null) return;

    setState(() {
      _isAddingToCart = true;
      _addToCartMessage = null;
    });
    try {
      final auth = context.read<AuthProvider>();
      await context.read<CartProvider>().addItem(auth, productId: product.id, quantity: 1);
      if (!mounted) return;
      setState(() => _addToCartMessage = 'Added to cart');
    } on ApiException catch (err) {
      if (!mounted) return;
      setState(() => _addToCartMessage = err.message);
    } catch (_) {
      if (!mounted) return;
      setState(() => _addToCartMessage = 'Failed to add to cart.');
    } finally {
      if (mounted) setState(() => _isAddingToCart = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(_product?.name ?? 'Product')),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_isLoading) {
      return const Center(child: CircularProgressIndicator(color: AppColors.matteGold));
    }
    if (_error != null) {
      return Center(child: Text(_error!));
    }
    final product = _product;
    if (product == null) {
      return const SizedBox.shrink();
    }

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          AspectRatio(
            aspectRatio: 1,
            child: product.images.isNotEmpty
                ? ClipRRect(
                    borderRadius: BorderRadius.circular(4),
                    child: Image.network(
                      product.images.first.url,
                      fit: BoxFit.cover,
                      errorBuilder: (context, error, stackTrace) => _imagePlaceholder(),
                    ),
                  )
                : _imagePlaceholder(),
          ),
          const SizedBox(height: 16),
          Text(product.name, style: Theme.of(context).textTheme.displayMedium),
          const SizedBox(height: 8),
          Text(formatCurrency(product.price), style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 8),
          if (product.averageRating != null)
            Text('★ ${product.averageRating!.toStringAsFixed(1)}'),
          const SizedBox(height: 8),
          Chip(
            label: Text(product.inStock ? 'In stock' : 'Out of stock'),
            backgroundColor: product.inStock
                ? AppColors.sageGreen.withOpacity(0.2)
                : AppColors.dustyRose.withOpacity(0.2),
          ),
          if (product.description != null) ...[
            const SizedBox(height: 16),
            Text(product.description!, style: Theme.of(context).textTheme.bodyMedium),
          ],
          if (product.variants.isNotEmpty) ...[
            const SizedBox(height: 16),
            Text('Options', style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 8),
            for (final variant in product.variants)
              Text(
                '${variant.name} — ${variant.stockQuantity > 0 ? "${variant.stockQuantity} in stock" : "Out of stock"}',
                style: Theme.of(context).textTheme.bodyMedium,
              ),
          ],
          const SizedBox(height: 24),
          ElevatedButton(
            onPressed: (product.inStock && !_isAddingToCart) ? _addToCart : null,
            child: Text(_isAddingToCart ? 'Adding...' : 'Add to cart'),
          ),
          if (_addToCartMessage != null)
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: Text(_addToCartMessage!),
            ),
        ],
      ),
    );
  }

  Widget _imagePlaceholder() {
    return Container(
      color: AppColors.warmBeige,
      alignment: Alignment.center,
      child: const Icon(Icons.image_outlined, size: 48, color: AppColors.charcoal),
    );
  }
}
