import 'package:flutter/foundation.dart';

import '../models/cart.dart';
import '../services/cart_service.dart';
import '../services/cart_session.dart';
import 'auth_provider.dart';

class CartProvider extends ChangeNotifier {
  Cart? _cart;
  bool _isLoading = false;
  String? _error;

  Cart? get cart => _cart;
  bool get isLoading => _isLoading;
  String? get error => _error;
  int get itemCount => _cart?.items.fold<int>(0, (sum, item) => sum + item.quantity) ?? 0;

  Future<void> loadCart(AuthProvider auth) async {
    _isLoading = true;
    _error = null;
    notifyListeners();
    try {
      if (auth.isAuthenticated) {
        _cart = await auth.authorizedRequest((token) => CartService.getCart(token: token));
      } else {
        final sessionId = await CartSession.getOrCreateSessionId();
        _cart = await CartService.getCart(sessionId: sessionId);
      }
    } catch (err) {
      _error = err.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> addItem(AuthProvider auth, {required String productId, int quantity = 1}) async {
    if (auth.isAuthenticated) {
      _cart = await auth.authorizedRequest(
        (token) => CartService.addItem(productId: productId, quantity: quantity, token: token),
      );
    } else {
      final sessionId = await CartSession.getOrCreateSessionId();
      _cart = await CartService.addItem(productId: productId, quantity: quantity, sessionId: sessionId);
    }
    notifyListeners();
  }

  Future<void> updateItem(AuthProvider auth, {required String itemId, required int quantity}) async {
    if (auth.isAuthenticated) {
      _cart = await auth.authorizedRequest(
        (token) => CartService.updateItem(itemId: itemId, quantity: quantity, token: token),
      );
    } else {
      final sessionId = await CartSession.getOrCreateSessionId();
      _cart = await CartService.updateItem(itemId: itemId, quantity: quantity, sessionId: sessionId);
    }
    notifyListeners();
  }

  Future<void> removeItem(AuthProvider auth, {required String itemId}) async {
    if (auth.isAuthenticated) {
      _cart = await auth.authorizedRequest((token) => CartService.removeItem(itemId: itemId, token: token));
    } else {
      final sessionId = await CartSession.getOrCreateSessionId();
      _cart = await CartService.removeItem(itemId: itemId, sessionId: sessionId);
    }
    notifyListeners();
  }

  /// Called right after login/register -- folds any guest cart into the
  /// account cart, same as AuthContext's login() on web.
  Future<void> mergeGuestCartIfNeeded(AuthProvider auth) async {
    final guestSessionId = await CartSession.peekSessionId();
    if (guestSessionId == null) return;

    try {
      _cart = await auth.authorizedRequest(
        (token) => CartService.mergeCart(sessionId: guestSessionId, token: token),
      );
      await CartSession.clear();
      notifyListeners();
    } catch (_) {
      // A stale/already-merged session id shouldn't block login.
    }
  }

  void clearLocal() {
    _cart = null;
    notifyListeners();
  }
}
