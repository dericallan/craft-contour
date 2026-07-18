class ProductImage {
  final String id;
  final String url;
  final int sortOrder;

  ProductImage({required this.id, required this.url, required this.sortOrder});

  factory ProductImage.fromJson(Map<String, dynamic> json) {
    return ProductImage(
      id: json['id'] as String,
      url: json['url'] as String,
      sortOrder: json['sort_order'] as int,
    );
  }
}

class ProductVariant {
  final String id;
  final String name;
  final String sku;
  final int stockQuantity;
  final double priceDelta;

  ProductVariant({
    required this.id,
    required this.name,
    required this.sku,
    required this.stockQuantity,
    required this.priceDelta,
  });

  factory ProductVariant.fromJson(Map<String, dynamic> json) {
    return ProductVariant(
      id: json['id'] as String,
      name: json['name'] as String,
      sku: json['sku'] as String,
      stockQuantity: json['stock_quantity'] as int,
      priceDelta: (json['price_delta'] as num).toDouble(),
    );
  }
}

class Product {
  final String id;
  final String categoryId;
  final String name;
  final String slug;
  final String? description;
  final double price;
  final String sku;
  final int stockQuantity;
  final int lowStockThreshold;
  final String status;
  final List<ProductImage> images;
  final List<ProductVariant> variants;
  final double? averageRating;

  Product({
    required this.id,
    required this.categoryId,
    required this.name,
    required this.slug,
    required this.description,
    required this.price,
    required this.sku,
    required this.stockQuantity,
    required this.lowStockThreshold,
    required this.status,
    required this.images,
    required this.variants,
    required this.averageRating,
  });

  bool get inStock => stockQuantity > 0;

  factory Product.fromJson(Map<String, dynamic> json) {
    return Product(
      id: json['id'] as String,
      categoryId: json['category_id'] as String,
      name: json['name'] as String,
      slug: json['slug'] as String,
      description: json['description'] as String?,
      price: (json['price'] as num).toDouble(),
      sku: json['sku'] as String,
      stockQuantity: json['stock_quantity'] as int,
      lowStockThreshold: json['low_stock_threshold'] as int,
      status: json['status'] as String,
      images: (json['images'] as List<dynamic>? ?? [])
          .map((i) => ProductImage.fromJson(i as Map<String, dynamic>))
          .toList(),
      variants: (json['variants'] as List<dynamic>? ?? [])
          .map((v) => ProductVariant.fromJson(v as Map<String, dynamic>))
          .toList(),
      averageRating: (json['average_rating'] as num?)?.toDouble(),
    );
  }
}

class PaginatedProducts {
  final List<Product> items;
  final int page;
  final int pageSize;
  final int total;

  PaginatedProducts({
    required this.items,
    required this.page,
    required this.pageSize,
    required this.total,
  });

  factory PaginatedProducts.fromJson(Map<String, dynamic> json) {
    return PaginatedProducts(
      items: (json['items'] as List<dynamic>)
          .map((p) => Product.fromJson(p as Map<String, dynamic>))
          .toList(),
      page: json['page'] as int,
      pageSize: json['page_size'] as int,
      total: json['total'] as int,
    );
  }
}
