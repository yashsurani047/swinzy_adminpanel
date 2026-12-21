import 'dart:async';
import 'package:flutter/material.dart';
import 'package:pinput/pinput.dart';
import '../services/auth_service.dart';
import '../services/session_service.dart';
import '../theme/app_theme.dart';
import '../widgets/custom_toast.dart';
import 'rider_home_screen.dart';

class OtpVerificationScreen extends StatefulWidget {
  final String mobileNumber;
  final String verificationId;
  final int? resendToken;

  const OtpVerificationScreen({
    super.key,
    required this.mobileNumber,
    required this.verificationId,
    this.resendToken,
  });

  @override
  State<OtpVerificationScreen> createState() => _OtpVerificationScreenState();
}

class _OtpVerificationScreenState extends State<OtpVerificationScreen> {
  String _otpCode = '';
  late String _currentVerificationId;
  int? _currentResendToken;
  bool _isLoading = false;
  int _countdown = 30;
  bool _isLockedOut = false;
  Duration? _lockoutRemaining;
  late final TextEditingController _pinController;

  bool get _isTestNumber {
    final clean = widget.mobileNumber.replaceAll(RegExp(r'\D'), '');
    return clean.endsWith('9999999901');
  }

  @override
  void initState() {
    super.initState();
    _currentVerificationId = widget.verificationId;
    _currentResendToken = widget.resendToken;
    _pinController = TextEditingController(text: _isTestNumber ? '123456' : '');
    if (_isTestNumber) {
      _otpCode = '123456';
    }
    _startCountdown();
    _checkLockout();
  }

  @override
  void dispose() {
    _pinController.dispose();
    super.dispose();
  }

  Future<void> _checkLockout() async {
    final canRequest = await SessionService.canRequestOtp();
    if (!canRequest) {
      final remaining = await SessionService.getLockoutRemaining();
      setState(() {
        _isLockedOut = true;
        _lockoutRemaining = remaining;
      });
      _startLockoutCountdown();
    }
  }

  void _startLockoutCountdown() {
    Future.delayed(const Duration(seconds: 1), () {
      if (mounted &&
          _lockoutRemaining != null &&
          _lockoutRemaining!.inSeconds > 0) {
        setState(() {
          _lockoutRemaining = Duration(
            seconds: _lockoutRemaining!.inSeconds - 1,
          );
        });
        _startLockoutCountdown();
      } else if (mounted) {
        setState(() {
          _isLockedOut = false;
          _lockoutRemaining = null;
        });
      }
    });
  }

  void _startCountdown() {
    Future.delayed(const Duration(seconds: 1), () {
      if (mounted && _countdown > 0) {
        setState(() => _countdown--);
        _startCountdown();
      }
    });
  }

  void _verifyOtp() async {
    final cleanOtp = SessionService.sanitizeOtp(_otpCode);
    if (cleanOtp.length < 6 || _isLoading) return;
    setState(() => _isLoading = true);

    var otpVerified = false;
    try {
      await AuthService.verifyOtp(
        verificationId: _currentVerificationId,
        smsCode: cleanOtp,
        phoneNumber: widget.mobileNumber,
      );
      otpVerified = true;

      final riderData = await AuthService.loginRider(widget.mobileNumber);

      // AuthService guarantees a non-empty token and a positive int id.
      final token = riderData['token'].toString();
      final int userId = riderData['id'] as int;

      await SessionService.saveSession(
        token: token,
        phone: widget.mobileNumber,
        userId: userId,
        userData: riderData,
      );
      await SessionService.recordOtpAttempt(true);

      if (mounted) {
        setState(() => _isLoading = false);
        CustomToast.show(context, 'Welcome back, Rider! 🛵', isSuccess: true);
        unawaited(
          Navigator.pushAndRemoveUntil(
            context,
            MaterialPageRoute(builder: (_) => const RiderHomeScreen()),
            (route) => false,
          ),
        );
      }
    } catch (e) {
      // Only a wrong code counts toward the OTP lockout; a login/network
      // failure after a correct OTP must not lock the rider out.
      if (!otpVerified) await SessionService.recordOtpAttempt(false);
      if (mounted) {
        setState(() => _isLoading = false);
        CustomToast.show(
          context,
          otpVerified
              ? 'Login failed. Please try again.'
              : 'Invalid OTP code. Please try again.',
          isError: true,
        );
        await _checkLockout();
      }
    }
  }

  void _resendOtp() async {
    if (_countdown > 0 || _isLockedOut) return;

    final canRequest = await SessionService.canRequestOtp();
    if (!canRequest) {
      await _checkLockout();
      return;
    }

    setState(() => _countdown = 30);
    _startCountdown();

    await AuthService.sendOtp(
      phoneNumber: widget.mobileNumber,
      resendToken: _currentResendToken,
      onCodeSent: (verificationId, resendToken) {
        if (mounted) {
          setState(() {
            _currentVerificationId = verificationId;
            _currentResendToken = resendToken;
          });
          CustomToast.show(context, 'OTP resent to +91 ${widget.mobileNumber}');
        }
      },
      onError: (error) {
        if (mounted) {
          CustomToast.show(context, error, isError: true);
        }
      },
      onAutoVerified: (_) {},
    );
  }

  @override
  Widget build(BuildContext context) {
    final screenWidth = MediaQuery.of(context).size.width;
    final pinWidth = ((screenWidth - 48 - 40) / 6).clamp(42.0, 52.0);

    final defaultPinTheme = PinTheme(
      width: pinWidth,
      height: 56,
      textStyle: AppTheme.lato(
        fontSize: 22,
        fontWeight: FontWeight.w900,
        color: AppTheme.textPrimary,
      ),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFCBD5E1), width: 1.5),
      ),
    );

    final focusedPinTheme = defaultPinTheme.copyWith(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppTheme.primary, width: 2),
        boxShadow: [
          BoxShadow(
            color: AppTheme.primary.withValues(alpha: 0.25),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
    );

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 18),
          onPressed: () => Navigator.pop(context),
        ),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Verify OTP',
                style: AppTheme.lato(
                  fontSize: 26,
                  fontWeight: FontWeight.w900,
                  color: AppTheme.textPrimary,
                ),
              ),
              const SizedBox(height: 8),

              Text(
                'Enter 6-digit code sent to +91 ${widget.mobileNumber}',
                style: AppTheme.lato(
                  fontSize: 14,
                  color: AppTheme.textSecondary,
                ),
              ),

              if (_isTestNumber) ...[
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 6,
                  ),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEF3C7),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(
                      color: const Color(0xFFFDE68A),
                    ),
                  ),
                  child: const Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        Icons.science_rounded,
                        size: 16,
                        color: Color(0xFFB45309),
                      ),
                      SizedBox(width: 6),
                      Text(
                        'Test Mobile: OTP is 123456',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: Color(0xFFB45309),
                          fontFamily: 'Lato',
                        ),
                      ),
                    ],
                  ),
                ),
              ],

              const SizedBox(height: 36),

              // PIN input
              Center(
                child: Pinput(
                  length: 6,
                  controller: _pinController,
                  defaultPinTheme: defaultPinTheme,
                  focusedPinTheme: focusedPinTheme,
                  keyboardType: TextInputType.number,
                  autofocus: true,
                  separatorBuilder: (_) => const SizedBox(width: 8),
                  onChanged: (val) => setState(() => _otpCode = val),
                  onCompleted: (pin) {
                    setState(() => _otpCode = pin);
                    _verifyOtp();
                  },
                ),
              ),

              const SizedBox(height: 32),

              // Verify button
              SizedBox(
                width: double.infinity,
                height: 52,
                child: ElevatedButton(
                  onPressed: _isLoading || _otpCode.length < 6
                      ? null
                      : _verifyOtp,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppTheme.primary,
                    foregroundColor: Colors.black,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                    ),
                    elevation: 0,
                  ),
                  child: _isLoading
                      ? const SizedBox(
                          width: 22,
                          height: 22,
                          child: CircularProgressIndicator(
                            strokeWidth: 2.5,
                            color: Colors.black,
                          ),
                        )
                      : Text(
                          'VERIFY & START DELIVERING',
                          style: AppTheme.lato(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.6,
                            color: Colors.black,
                          ),
                        ),
                ),
              ),

              const SizedBox(height: 24),

              // Lockout indicator
              if (_isLockedOut && _lockoutRemaining != null) ...[
                Center(
                  child: Text(
                    "Too many attempts. Try again in ${_lockoutRemaining!.inMinutes}:${(_lockoutRemaining!.inSeconds % 60).toString().padLeft(2, '0')}",
                    style: AppTheme.lato(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                      color: Colors.red,
                    ),
                  ),
                ),
                const SizedBox(height: 16),
              ],

              // Resend OTP
              Center(
                child: TextButton(
                  onPressed: (_countdown == 0 && !_isLockedOut)
                      ? _resendOtp
                      : null,
                  child: Text(
                    _isLockedOut
                        ? 'Locked - wait for unlock'
                        : _countdown > 0
                        ? 'Resend code in ${_countdown}s'
                        : 'Resend OTP',
                    style: AppTheme.lato(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w700,
                      color: _isLockedOut || _countdown > 0
                          ? AppTheme.textMuted
                          : AppTheme.primary,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
