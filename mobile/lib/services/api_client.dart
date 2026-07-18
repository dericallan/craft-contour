import 'dart:convert';

import 'package:http/http.dart' as http;

import '../config/api_config.dart';

class ApiException implements Exception {
  final int status;
  final String code;
  final String message;

  ApiException({required this.status, required this.code, required this.message});

  @override
  String toString() => message;
}

class ApiClient {
  static Future<dynamic> request(
    String path, {
    String method = 'GET',
    Map<String, dynamic>? body,
    Map<String, String>? queryParams,
    String? token,
  }) async {
    final uri = Uri.parse('${ApiConfig.baseUrl}$path').replace(
      queryParameters: (queryParams != null && queryParams.isNotEmpty) ? queryParams : null,
    );

    final headers = <String, String>{
      'Content-Type': 'application/json',
      if (token != null) 'Authorization': 'Bearer $token',
    };

    final encodedBody = body != null ? jsonEncode(body) : null;

    http.Response response;
    switch (method) {
      case 'POST':
        response = await http.post(uri, headers: headers, body: encodedBody);
        break;
      case 'PATCH':
        response = await http.patch(uri, headers: headers, body: encodedBody);
        break;
      case 'DELETE':
        response = await http.delete(uri, headers: headers, body: encodedBody);
        break;
      default:
        response = await http.get(uri, headers: headers);
    }

    if (response.statusCode == 204) {
      return null;
    }

    dynamic decoded;
    if (response.body.isNotEmpty) {
      try {
        decoded = jsonDecode(response.body);
      } catch (_) {
        decoded = null;
      }
    }

    if (response.statusCode < 200 || response.statusCode >= 300) {
      String code = 'UNKNOWN_ERROR';
      String message = 'Request failed';
      if (decoded is Map<String, dynamic>) {
        final error = decoded['error'];
        if (error is Map<String, dynamic>) {
          code = (error['code'] as String?) ?? code;
          message = (error['message'] as String?) ?? message;
        } else if (decoded['detail'] != null) {
          message = decoded['detail'].toString();
        }
      }
      throw ApiException(status: response.statusCode, code: code, message: message);
    }

    return decoded;
  }
}
