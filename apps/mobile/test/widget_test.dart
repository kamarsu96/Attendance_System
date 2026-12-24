import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:attedance_register_mobile_app/providers/auth_provider.dart';
import 'package:attedance_register_mobile_app/screens/login_screen.dart';
import 'package:attedance_register_mobile_app/services/api_service.dart';

class FakeApi extends ApiService {
  Future<http.Response> Function() reply = () async => throw Exception('offline');
  Map<String, dynamic>? sent;

  void answer(int status, Map<String, dynamic> body) =>
      reply = () async => http.Response(jsonEncode(body), status);

  @override
  Future<http.Response> post(String endpoint, Map<String, dynamic> body) {
    sent = body;
    return reply();
  }
}

void main() {
  late FakeApi api;
  late AuthProvider auth;

  setUp(() {
    SharedPreferences.setMockInitialValues({});
    ApiService.sessionToken = null;
    api = FakeApi();
    auth = AuthProvider(apiService: api);
  });

  Future<void> open(WidgetTester tester, {Size size = const Size(390, 844)}) async {
    tester.view.physicalSize = size;
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(ChangeNotifierProvider.value(
      value: auth,
      child: const MaterialApp(home: LoginScreen()),
    ));
  }

  Future<void> signIn(WidgetTester tester, {String username = 'admin'}) async {
    await tester.enterText(find.byType(TextField).at(0), ' $username ');
    await tester.enterText(find.byType(TextField).at(1), 'secret');
    await tester.tap(find.text('Sign in'));
    await tester.pump();
  }

  testWidgets('empty form asks for every field', (tester) async {
    await open(tester);
    await tester.tap(find.text('Sign in'));
    await tester.pump();
    expect(find.text('Please complete the highlighted fields.'), findsOneWidget);
    expect(find.text('Please enter your email or username.'), findsOneWidget);
    expect(find.text('Please enter your password.'), findsOneWidget);
    expect(api.sent, isNull);
  });

  testWidgets('badly formed email is rejected before sending', (tester) async {
    await open(tester);
    await signIn(tester, username: 'jamie@acme');
    expect(find.text('Enter a valid email, such as name@company.com.'), findsOneWidget);
    expect(api.sent, isNull);
  });

  testWidgets('shows the message sent by the backend', (tester) async {
    await open(tester);
    for (final code in ['SERVER_ERROR', 'INVALID_CREDENTIALS', 'ACCOUNT_LOCKED', 'ORGANISATION_SUSPENDED']) {
      api.answer(403, {'code': code, 'message': 'Message for $code'});
      await signIn(tester);
      await tester.pump();
      expect(find.text('Message for $code'), findsOneWidget);
      expect(find.text('Try again'), findsNothing);
    }
    expect(api.sent, {'username': 'admin', 'password': 'secret'});
  });

  testWidgets('offers to try again when offline', (tester) async {
    await open(tester);
    await signIn(tester);
    await tester.pump();
    expect(find.textContaining('Unable to connect.'), findsOneWidget);
    expect(find.text('Try again'), findsOneWidget);
  });

  for (final remember in [false, true]) {
    testWidgets('signs in, remember me: $remember', (tester) async {
      await open(tester);
      final response = Completer<http.Response>();
      api.reply = () => response.future;
      if (remember) await tester.tap(find.text('Remember me'));
      await signIn(tester);
      expect(find.text('Signing in…'), findsOneWidget);

      response.complete(http.Response(jsonEncode({'token': 't', 'user': {'id': 1}}), 200));
      await tester.pump();
      await tester.pump();
      expect(find.text('Opening your workspace…'), findsOneWidget);
      await tester.pump(const Duration(seconds: 1));

      expect(auth.isAuthenticated, isTrue);
      expect(ApiService.sessionToken, 't');
      final prefs = await SharedPreferences.getInstance();
      expect(prefs.getString('auth_token'), remember ? 't' : null);
    });
  }

  testWidgets('fits a small phone with large text', (tester) async {
    tester.platformDispatcher.textScaleFactorTestValue = 1.5;
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    await open(tester, size: const Size(320, 568));
    expect(tester.takeException(), isNull);
  });
}
