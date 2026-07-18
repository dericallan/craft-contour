import '../models/cart.dart';
import 'api_client.dart';

class CartService {
  static Future<Cart> getCart({String? sessionId, String? token}) async {
    final json = await ApiClient.request(
      '/cart',
      queryParams: sessionId != null ? {'session_id': sessionId} : null,
      token: token,
    );
    return Cart.fromJson(json as Map<String, dynamic>);
  }

  static Future<Cart> addItem({
    required String productId,
    String? variantId,
    required int quantity,
    String? sessionId,
    String? token,
  }) async {
    final json = await ApiClient.request(
      '/cart/items',
      method: 'POST',
      queryParams: sessionId != null ? {'session_id': sessionId} : null,
      token: token,
      body: {
        'product_id': productId,
        if (variantId != null) 'variant_id': variantId,
        'quantity': quantity,
      },
    );
    return Cart.fromJson(json as Map<String, dynamic>);
  }

  static Future<Cart> updateItem({
    required String itemId,
    required int quantity,
    String? sessionId,
    String? token,
  }) async {
    final json = await ApiClient.request(
      '/cart/items/$itemId',
      method: 'PATCH',
      queryParams: sessionId != null ? {'session_id': sessionId} : null,
      token: token,
      body: {'quantity': quantity},
    );
    return Cart.fromJson(json as Map<String, dynamic>);
  }

  static Future<Cart> removeItem({required String itemId, String? sessionId, String? token}) async {
    final json = await ApiClient.request(
      '/cart/items/$itemId',
      method: 'DELETE',
      queryParams: sessionId != null ? {'session_id': sessionId} : null,
      token: token,
    );
    return Cart.fromJson(json as Map<String, dynamic>);
  }

  static Future<Cart> mergeCart({required String sessionId, required String token}) async {
    final json = await ApiClient.request(
      '/cart/merge',
      method: 'POST',
      token: token,
      body: {'session_id': sessionId},
    );
    return Cart.fromJson(json as Map<String, dynamic>);
  }
}
