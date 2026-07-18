import 'package:flutter/foundation.dart';

import '../models/user.dart';
import '../services/api_client.dart';
import '../services/auth_service.dart';
import '../services/token_storage.dart';

class AuthProvider extends ChangeNotifier {
  User? _user;
  String? _accessToken;
  String? _refreshToken;
  bool _isBootstrapping = true;

  User? get user => _user;
  bool get isAuthenticated => _user != null;
  bool get isBootstrapping => _isBootstrapping;
  String? get accessToken => _accessToken;

  Future<void> bootstrap() async {
    final storedRefreshToken = await TokenStorage.readRefreshToken();
    if (storedRefreshToken == null) {
      _isBootstrapping = false;
      notifyListeners();
      return;
    }

    try {
      final tokens = await AuthService.refresh(storedRefreshToken);
      _accessToken = tokens.accessToken;
      _refreshToken = tokens.refreshToken;
      await TokenStorage.saveRefreshToken(tokens.refreshToken);
      _user = await AuthService.fetchCurrentUser(tokens.accessToken);
    } catch (_) {
      await _clearSession();
    }

    _isBootstrapping = false;
    notifyListeners();
  }

  Future<void> login({required String email, required String password}) async {
    final tokens = await AuthService.login(email: email, password: password);
    _accessToken = tokens.accessToken;
    _refreshToken = tokens.refreshToken;
    await TokenStorage.saveRefreshToken(tokens.refreshToken);
    _user = await AuthService.fetchCurrentUser(tokens.accessToken);
    notifyListeners();
  }

  Future<void> register({
    required String email,
    required String password,
    required String fullName,
  }) async {
    final tokens = await AuthService.register(email: email, password: password, fullName: fullName);
    _accessToken = tokens.accessToken;
    _refreshToken = tokens.refreshToken;
    await TokenStorage.saveRefreshToken(tokens.refreshToken);
    _user = await AuthService.fetchCurrentUser(tokens.accessToken);
    notifyListeners();
  }

  Future<void> logout() async {
    if (_accessToken != null && _refreshToken != null) {
      try {
        await AuthService.logout(accessToken: _accessToken!, refreshToken: _refreshToken!);
      } catch (_) {
        // Best-effort server-side revoke; local session clears regardless.
      }
    }
    await _clearSession();
    notifyListeners();
  }

  Future<void> _clearSession() async {
    _user = null;
    _accessToken = null;
    _refreshToken = null;
    await TokenStorage.clear();
  }

  /// Runs [attempt] with the current access token; on a 401 it refreshes
  /// once and retries, mirroring the web/admin authFetch pattern.
  Future<T> authorizedRequest<T>(Future<T> Function(String token) attempt) async {
    if (_accessToken == null) {
      throw ApiException(status: 401, code: 'UNAUTHENTICATED', message: 'Not signed in.');
    }
    try {
      return await attempt(_accessToken!);
    } on ApiException catch (error) {
      if (error.status == 401 && _refreshToken != null) {
        try {
          final tokens = await AuthService.refresh(_refreshToken!);
          _accessToken = tokens.accessToken;
          _refreshToken = tokens.refreshToken;
          await TokenStorage.saveRefreshToken(tokens.refreshToken);
          notifyListeners();
          return await attempt(_accessToken!);
        } catch (_) {
          await _clearSession();
          notifyListeners();
          rethrow;
        }
      }
      rethrow;
    }
  }
}
