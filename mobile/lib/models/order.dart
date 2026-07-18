import 'address.dart';

class OrderItem {
  final String id;
  final String productId;
  final String? variantId;
  final String productName;
  final int quantity;
  final double unitPrice;

  OrderItem({
    required this.id,
    required this.productId,
    required this.variantId,
    required this.productName,
    required this.quantity,
    required this.unitPrice,
  });

  factory OrderItem.fromJson(Map<String, dynamic> json) {
    return OrderItem(
      id: json['id'] as String,
      productId: json['product_id'] as String,
      variantId: json['variant_id'] as String?,
      productName: json['product_name'] as String,
      quantity: json['quantity'] as int,
      unitPrice: (json['unit_price'] as num).toDouble(),
    );
  }
}

class Order {
  final String id;
  final String userId;
  final String status;
  final double subtotal;
  final double discountTotal;
  final double shippingTotal;
  final double total;
  final String? trackingNumber;
  final Address shippingAddress;
  final List<OrderItem> items;
  final String createdAt;
  final String? razorpayOrderId;
  final String? razorpayKeyId;

  Order({
    required this.id,
    required this.userId,
    required this.status,
    required this.subtotal,
    required this.discountTotal,
    required this.shippingTotal,
    required this.total,
    required this.trackingNumber,
    required this.shippingAddress,
    required this.items,
    required this.createdAt,
    this.razorpayOrderId,
    this.razorpayKeyId,
  });

  factory Order.fromJson(Map<String, dynamic> json) {
    return Order(
      id: json['id'] as String,
      userId: json['user_id'] as String,
      status: json['status'] as String,
      subtotal: (json['subtotal'] as num).toDouble(),
      discountTotal: (json['discount_total'] as num).toDouble(),
      shippingTotal: (json['shipping_total'] as num).toDouble(),
      total: (json['total'] as num).toDouble(),
      trackingNumber: json['tracking_number'] as String?,
      shippingAddress: Address.fromJson(json['shipping_address'] as Map<String, dynamic>),
      items: (json['items'] as List<dynamic>)
          .map((i) => OrderItem.fromJson(i as Map<String, dynamic>))
          .toList(),
      createdAt: json['created_at'] as String,
      razorpayOrderId: json['razorpay_order_id'] as String?,
      razorpayKeyId: json['razorpay_key_id'] as String?,
    );
  }
}

class PaginatedOrders {
  final List<Order> items;
  final int page;
  final int pageSize;
  final int total;

  PaginatedOrders({
    required this.items,
    required this.page,
    required this.pageSize,
    required this.total,
  });

  factory PaginatedOrders.fromJson(Map<String, dynamic> json) {
    return PaginatedOrders(
      items: (json['items'] as List<dynamic>)
          .map((o) => Order.fromJson(o as Map<String, dynamic>))
          .toList(),
      page: json['page'] as int,
      pageSize: json['page_size'] as int,
      total: json['total'] as int,
    );
  }
}
