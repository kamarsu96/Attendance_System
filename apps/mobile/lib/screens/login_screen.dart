import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../theme/workora_colors.dart';
import '../widgets/workora_header.dart';

enum _Status { idle, loading, success }

enum _Tone { neutral, danger, success }

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  static final _emailPattern = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$');

  final _username = _Field();
  final _password = _Field();

  _Status _status = _Status.idle;
  _Tone _bannerTone = _Tone.neutral;
  String? _banner;
  bool _canRetry = false;
  bool _remember = false;
  bool _showPassword = false;

  bool get _idle => _status == _Status.idle;

  @override
  void dispose() {
    for (final field in [_username, _password]) {
      field.dispose();
    }
    super.dispose();
  }

  void _showBanner(_Tone tone, String text, {bool canRetry = false}) {
    setState(() {
      _bannerTone = tone;
      _banner = text;
      _canRetry = canRetry;
    });
  }

  bool _validate() {
    final username = _username.text.trim();
    _password.error = _password.text.isEmpty ? 'Please enter your password.' : null;
    _username.error = username.isEmpty
        ? 'Please enter your email or username.'
        // Usernames are allowed too, so only text containing "@" is checked as an email
        : username.contains('@') && !_emailPattern.hasMatch(username)
            ? 'Enter a valid email, such as name@company.com.'
            : null;

    _banner = null;
    _canRetry = false;
    if (username.isEmpty || _password.text.isEmpty) {
      _bannerTone = _Tone.neutral;
      _banner = 'Please complete the highlighted fields.';
    }
    setState(() {});
    for (final field in [_username, _password]) {
      if (field.error != null) {
        field.focus.requestFocus();
        return false;
      }
    }
    return true;
  }

  Future<void> _submit() async {
    if (!_idle || !_validate()) return;
    FocusScope.of(context).unfocus();
    setState(() => _status = _Status.loading);

    final auth = Provider.of<AuthProvider>(context, listen: false);
    final error = await auth.login(
      username: _username.text.trim(),
      password: _password.text,
      remember: _remember,
    );
    if (!mounted) return;

    if (error != null) {
      setState(() => _status = _Status.idle);
      _showLoginError(error);
      return;
    }
    setState(() => _status = _Status.success);
    _showBanner(_Tone.success, 'Signed in. Opening your workspace…');
    TextInput.finishAutofillContext();
    // Leave the confirmation on screen long enough to be read
    await Future.delayed(const Duration(milliseconds: 600));
    auth.openWorkspace();
  }

  void _showLoginError(LoginError error) {
    switch (error.code) {
      case 'INVALID_CREDENTIALS':
        _password.error = ''; // Red border only; the banner carries the message
        _showBanner(_Tone.danger, error.message);
        break;
      case 'ACCOUNT_LOCKED':
      case 'ACCOUNT_INACTIVE':
        _showBanner(_Tone.neutral, error.message);
        break;
      default:
        _showBanner(_Tone.danger, error.message, canRetry: error.code == 'NETWORK');
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: WorkoraColors.canvas,
      body: AnnotatedRegion<SystemUiOverlayStyle>(
        value: SystemUiOverlayStyle.dark,
        child: CustomScrollView(
          slivers: [
            const SliverToBoxAdapter(child: WorkoraHeader()),
            SliverToBoxAdapter(child: _buildForm()),
            SliverFillRemaining(
              hasScrollBody: false,
              child: Align(alignment: Alignment.bottomCenter, child: _buildFooter()),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildForm() {
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 520),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 24, 24, 32),
          child: AutofillGroup(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text(
                  'Welcome back',
                  style: TextStyle(fontSize: 26, fontWeight: FontWeight.w600, color: WorkoraColors.navy),
                ),
                const SizedBox(height: 8),
                const Text(
                  'Sign in to access your workspace.',
                  style: TextStyle(fontSize: 15, color: WorkoraColors.textSecondary),
                ),
                if (_banner != null) _buildBanner(),
                if (_canRetry) _buildRetryButton(),
                _buildField(
                  _username,
                  label: 'Email Address / Username',
                  hint: 'Enter your email or username.',
                  autofocus: true,
                  keyboardType: TextInputType.emailAddress,
                  autofillHints: const [AutofillHints.username],
                ),
                _buildField(
                  _password,
                  label: 'Password',
                  hint: 'Enter your password.',
                  obscure: !_showPassword,
                  autofillHints: const [AutofillHints.password],
                  onSubmitted: (_) => _submit(),
                  suffix: IconButton(
                    tooltip: _showPassword ? 'Hide password' : 'Show password',
                    icon: Icon(
                      _showPassword ? Icons.visibility_off_outlined : Icons.visibility_outlined,
                      color: WorkoraColors.textSecondary,
                    ),
                    onPressed: _idle ? () => setState(() => _showPassword = !_showPassword) : null,
                  ),
                ),
                const SizedBox(height: 4),
                _buildOptions(),
                const SizedBox(height: 12),
                _buildSubmitButton(),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildBanner() {
    final (background, badge, icon) = switch (_bannerTone) {
      _Tone.neutral => (WorkoraColors.primaryTint, WorkoraColors.navy, Icons.error),
      _Tone.danger => (WorkoraColors.dangerTint, WorkoraColors.danger, Icons.error),
      _Tone.success => (WorkoraColors.successTint, WorkoraColors.success, Icons.check_circle),
    };
    return Semantics(
      liveRegion: true,
      child: Container(
        margin: const EdgeInsets.only(top: 16),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        decoration: BoxDecoration(color: background, borderRadius: BorderRadius.circular(10)),
        child: Row(
          children: [
            Icon(icon, size: 22, color: badge),
            const SizedBox(width: 12),
            Expanded(
              child: Text(_banner!, style: const TextStyle(fontSize: 14, height: 1.4, color: WorkoraColors.text)),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRetryButton() {
    return Padding(
      padding: const EdgeInsets.only(top: 14),
      child: OutlinedButton(
        onPressed: _idle ? _submit : null,
        style: OutlinedButton.styleFrom(
          minimumSize: const Size.fromHeight(52),
          backgroundColor: WorkoraColors.surface,
          foregroundColor: WorkoraColors.navy,
          side: const BorderSide(color: WorkoraColors.borderStrong),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
          textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
        ),
        child: const Text('Try again'),
      ),
    );
  }

  Widget _buildField(
    _Field field, {
    required String label,
    required String hint,
    bool autofocus = false,
    bool obscure = false,
    TextInputType? keyboardType,
    Iterable<String>? autofillHints,
    ValueChanged<String>? onSubmitted,
    Widget? suffix,
  }) {
    final hasError = field.error != null;
    OutlineInputBorder border(Color color, [double width = 1]) => OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: BorderSide(color: color, width: width),
        );

    return Padding(
      padding: const EdgeInsets.only(top: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          ExcludeSemantics(
            child: Text(
              label,
              style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: WorkoraColors.navy),
            ),
          ),
          const SizedBox(height: 8),
          Semantics(
            label: label,
            child: TextField(
              controller: field.controller,
              focusNode: field.focus,
              enabled: _idle,
              autofocus: autofocus,
              obscureText: obscure,
              autocorrect: false,
              enableSuggestions: false,
              keyboardType: keyboardType,
              textInputAction: onSubmitted == null ? TextInputAction.next : TextInputAction.done,
              autofillHints: autofillHints,
              onChanged: (_) {
                if (hasError) setState(() => field.error = null);
              },
              onSubmitted: onSubmitted,
              style: TextStyle(fontSize: 16, color: _idle ? WorkoraColors.text : WorkoraColors.textSecondary),
              decoration: InputDecoration(
                hintText: hint,
                hintStyle: const TextStyle(color: WorkoraColors.textSecondary),
                filled: true,
                fillColor: _idle ? WorkoraColors.surface : WorkoraColors.subtle,
                contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                suffixIcon: suffix,
                enabledBorder: border(hasError ? WorkoraColors.danger : WorkoraColors.borderStrong),
                focusedBorder: border(hasError ? WorkoraColors.danger : WorkoraColors.primary, 2),
                disabledBorder: border(WorkoraColors.border),
              ),
            ),
          ),
          if (hasError && field.error!.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 6),
              child: Row(
                children: [
                  const Icon(Icons.error, size: 18, color: WorkoraColors.danger),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      field.error!,
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w500,
                        color: WorkoraColors.onDangerTint,
                      ),
                    ),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildOptions() {
    final onChanged = _idle ? (bool? value) => setState(() => _remember = value ?? false) : null;
    return Wrap(
      alignment: WrapAlignment.spaceBetween,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        InkWell(
          onTap: onChanged == null ? null : () => onChanged(!_remember),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Transform.translate(
                offset: const Offset(-14, 0), // Line the box up with the fields
                child: Checkbox(
                  value: _remember,
                  onChanged: onChanged,
                  activeColor: WorkoraColors.primary,
                  side: const BorderSide(color: WorkoraColors.textSecondary),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(4)),
                ),
              ),
              Flexible(
                child: Transform.translate(
                  offset: const Offset(-16, 0),
                  child: const Text('Remember me', style: TextStyle(fontSize: 14, color: WorkoraColors.navy)),
                ),
              ),
            ],
          ),
        ),
        _buildLink(
          'Forgot password?',
          _idle ? () => _showBanner(_Tone.neutral, 'To reset your password, contact your administrator.') : null,
        ),
      ],
    );
  }

  Widget _buildLink(String text, VoidCallback? onPressed) {
    return TextButton(
      onPressed: onPressed,
      style: TextButton.styleFrom(
        padding: EdgeInsets.zero,
        foregroundColor: WorkoraColors.primaryHover,
        disabledForegroundColor: WorkoraColors.primaryHover,
        textStyle: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
      ),
      child: Text(text),
    );
  }

  Widget _buildSubmitButton() {
    final (label, background, foreground) = switch (_status) {
      _Status.idle => ('Sign in', WorkoraColors.primary, Colors.white),
      _Status.loading => ('Signing in…', WorkoraColors.primaryHover, Colors.white),
      _Status.success => ('Opening your workspace…', WorkoraColors.success, WorkoraColors.onSuccess),
    };
    return FilledButton(
      onPressed: _idle ? _submit : null,
      style: FilledButton.styleFrom(
        minimumSize: const Size.fromHeight(52),
        backgroundColor: background,
        disabledBackgroundColor: background,
        foregroundColor: foreground,
        disabledForegroundColor: foreground,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
      ),
      child: Text(label),
    );
  }

  Widget _buildFooter() {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        color: WorkoraColors.surface,
        border: Border(top: BorderSide(color: WorkoraColors.borderStrong)),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              _buildLink(
                'Need help? Contact support',
                _idle ? () => _showBanner(_Tone.neutral, 'For help signing in, contact your administrator.') : null,
              ),
              const Text(
                '© WORKORA. All rights reserved.',
                style: TextStyle(fontSize: 12, color: WorkoraColors.textSecondary),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Text, focus and error of one form field. An empty error shows only the red border.
class _Field {
  final controller = TextEditingController();
  final focus = FocusNode();
  String? error;

  String get text => controller.text;

  void dispose() {
    controller.dispose();
    focus.dispose();
  }
}
