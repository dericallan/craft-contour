import '../models/user.dart';
import 'api_client.dart';

class AuthService {
  static Future<TokenResponse> register({
    required String email,
    required String password,
    required String fullName,
  }) async {
    await ApiClient.request(
      '/auth/register',
      method: 'POST',
      body: {'email': email, 'password': password, 'full_name': fullName},
    );
    return login(email: email, password: password);
  }

  static Future<TokenResponse> login({required String email, required String password}) async {
    final json = await ApiClient.request(
      '/auth/login',
      method: 'POST',
      body: {'email': email, 'password': password},
    );
    return TokenResponse.fromJson(json as Map<String, dynamic>);
  }

  static Future<TokenResponse> refresh(String refreshToken) async {
    final json = await ApiClient.request(
      '/auth/refresh',
      method: 'POST',
      body: {'refresh_token': refreshToken},
    );
    return TokenResponse.fromJson(json as Map<String, dynamic>);
  }

  static Future<User> fetchCurrentUser(String accessToken) async {
    final json = await ApiClient.request('/auth/me', token: accessToken);
    return User.fromJson(json as Map<String, dynamic>);
  }

  static Future<void> logout({required String accessToken, required String refreshToken}) async {
    await ApiClient.request(
      '/auth/logout',
      method: 'POST',
      token: accessToken,
      body: {'refresh_token': refreshToken},
    );
  }
}
