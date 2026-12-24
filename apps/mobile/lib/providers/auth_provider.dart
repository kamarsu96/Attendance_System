import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../services/api_service.dart';

/// Why a login failed. [code] comes from the backend, or is `NETWORK`.
class LoginError {
  const LoginError(this.code, this.message);

  final String code;
  final String message;
}

class AuthProvider with ChangeNotifier {
  AuthProvider({ApiService? apiService}) : _apiService = apiService ?? ApiService();

  final ApiService _apiService;
  String? _token;
  Map<String, dynamic>? _user;

  bool get isAuthenticated => _token != null;
  Map<String, dynamic>? get user => _user;

  /// Returns null on success. Call [openWorkspace] to leave the login screen.
  Future<LoginError?> login({
    required String username,
    required String password,
    required bool remember,
  }) async {
    final http.Response response;
    try {
      response = await _apiService.post('/auth/login', {
        'username': username,
        'password': password,
      }).timeout(const Duration(seconds: 20));
    } catch (_) {
      return const LoginError(
        'NETWORK',
        'Unable to connect. Please check your internet connection and try again.',
      );
    }

    try {
      final data = jsonDecode(response.body) as Map<String, dynamic>;
      if (response.statusCode != 200) {
        return LoginError(data['code'] as String, data['message'] as String);
      }

      _token = data['token'] as String;
      _user = data['user'] as Map<String, dynamic>;
      ApiService.sessionToken = _token;
      if (remember) {
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString('auth_token', _token!);
        await prefs.setString('user_data', jsonEncode(_user));
      }
      return null;
    } catch (_) {
      return const LoginError('SERVER_ERROR', 'Something went wrong. Please try again.');
    }
  }

  void openWorkspace() => notifyListeners();

  Future<void> logout() async {
    _token = null;
    _user = null;
    ApiService.sessionToken = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('auth_token');
    await prefs.remove('user_data');
    notifyListeners();
  }

  Future<void> tryAutoLogin() async {
    if (_token != null) return;
    final prefs = await SharedPreferences.getInstance();
    if (!prefs.containsKey('auth_token')) return;

    _token = prefs.getString('auth_token');
    _user = jsonDecode(prefs.getString('user_data')!);
    notifyListeners();
  }
}
