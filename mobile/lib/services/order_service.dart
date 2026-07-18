import '../models/order.dart';
import 'api_client.dart';

class OrderService {
  static Future<Order> checkout({
    required String token,
    required Map<String, dynamic> shippingAddress,
    String? couponCode,
  }) async {
    final json = await ApiClient.request(
      '/orders/checkout',
      method: 'POST',
      token: token,
      body: {
        'shipping_address': shippingAddress,
        if (couponCode != null && couponCode.isNotEmpty) 'coupon_code': couponCode,
      },
    );
    return Order.fromJson(json as Map<String, dynamic>);
  }

  static Future<PaginatedOrders> listOrders({required String token, int page = 1}) async {
    final json = await ApiClient.request(
      '/orders',
      token: token,
      queryParams: {'page': page.toString()},
    );
    return PaginatedOrders.fromJson(json as Map<String, dynamic>);
  }

  static Future<Order> getOrder({required String token, required String orderId}) async {
    final json = await ApiClient.request('/orders/$orderId', token: token);
    return Order.fromJson(json as Map<String, dynamic>);
  }

  static Future<Order> cancelOrder({required String token, required String orderId}) async {
    final json = await ApiClient.request('/orders/$orderId/cancel', method: 'POST', token: token);
    return Order.fromJson(json as Map<String, dynamic>);
  }
}
