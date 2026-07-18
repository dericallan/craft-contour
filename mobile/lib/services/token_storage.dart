import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Persists the refresh token only -- the access token is kept in memory
/// (AuthProvider) and re-derived via /auth/refresh on app start, same
/// pattern as the web/admin clients.
class TokenStorage {
  static const _refreshTokenKey = 'cc_refresh_token';
  static const _storage = FlutterSecureStorage();

  static Future<void> saveRefreshToken(String token) {
    return _storage.write(key: _refreshTokenKey, value: token);
  }

  static Future<String?> readRefreshToken() {
    return _storage.read(key: _refreshTokenKey);
  }

  static Future<void> clear() {
    return _storage.delete(key: _refreshTokenKey);
  }
}
