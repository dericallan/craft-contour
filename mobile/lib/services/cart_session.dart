import 'package:shared_preferences/shared_preferences.dart';
import 'package:uuid/uuid.dart';

/// Guest cart identity, mirroring frontend/lib/cart-session.ts -- a random id
/// persisted locally so an unauthenticated visitor's cart survives app
/// restarts, then merged into their account cart on login via POST /cart/merge.
class CartSession {
  static const _sessionIdKey = 'cc_guest_cart_session_id';
  static const _uuid = Uuid();

  static Future<String> getOrCreateSessionId() async {
    final prefs = await SharedPreferences.getInstance();
    final existing = prefs.getString(_sessionIdKey);
    if (existing != null) return existing;

    final generated = _uuid.v4();
    await prefs.setString(_sessionIdKey, generated);
    return generated;
  }

  static Future<String?> peekSessionId() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_sessionIdKey);
  }

  static Future<void> clear() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_sessionIdKey);
  }
}
