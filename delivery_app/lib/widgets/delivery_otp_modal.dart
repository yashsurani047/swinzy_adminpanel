import 'package:flutter/material.dart';
import 'package:pinput/pinput.dart';
import '../services/orders_api.dart';
import '../services/session_service.dart';
import '../theme/app_theme.dart';
import 'custom_toast.dart';

class DeliveryOtpModal extends StatefulWidget {
  final Map<String, dynamic> order;

  const DeliveryOtpModal({super.key, required this.order});

  static Future<bool?> show(
    BuildContext context, {
    required Map<String, dynamic> order,
  }) {
    return showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => DeliveryOtpModal(order: order),
    );
  }

  @override
  State<DeliveryOtpModal> createState() => _DeliveryOtpModalState();
}

class _DeliveryOtpModalState extends State<DeliveryOtpModal> {
  String _otp = '';
  bool _isLoading = false;
  String? _errorMessage;

  @override
  Widget build(BuildContext context) {
    final orderId = widget.order['id'] ?? widget.order['order_id'] ?? '';
    final customerName =
        widget.order['user_name'] ??
        widget.order['customer_name'] ??
        (widget.order['user'] is Map ? widget.order['user']['name'] : null) ??
        'Customer';

    final defaultPinTheme = PinTheme(
      width: 52,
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
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppTheme.primary, width: 2),
        boxShadow: [
          BoxShadow(
            color: AppTheme.primary.withValues(alpha: 0.2),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
    );

    return Container(
      padding: EdgeInsets.only(
        left: 20,
        right: 20,
        top: 24,
        bottom: MediaQuery.of(context).viewInsets.bottom + 24,
      ),
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Drag handle
          Container(
            width: 44,
            height: 4.5,
            decoration: BoxDecoration(
              color: Colors.grey.shade300,
              borderRadius: BorderRadius.circular(10),
            ),
          ),
          const SizedBox(height: 20),

          // Shield Icon
          Container(
            padding: const EdgeInsets.all(16),
            decoration: const BoxDecoration(
              color: Color(0xFFFEF3C7),
              shape: BoxShape.circle,
            ),
            child: const Icon(
              Icons.verified_user_rounded,
              color: Color(0xFFD97706),
              size: 36,
            ),
          ),
          const SizedBox(height: 14),

          Text(
            'Verify Delivery OTP',
            style: AppTheme.lato(
              fontSize: 18,
              fontWeight: FontWeight.w900,
              color: AppTheme.textPrimary,
            ),
          ),
          const SizedBox(height: 4),

          Text(
            'Ask $customerName for the 4-digit OTP shown in their app to confirm Order #$orderId',
            textAlign: TextAlign.center,
            style: AppTheme.lato(fontSize: 13, color: AppTheme.textSecondary),
          ),
          const SizedBox(height: 20),

          // PIN Input
          Pinput(
            length: 4,
            defaultPinTheme: defaultPinTheme,
            focusedPinTheme: focusedPinTheme,
            keyboardType: TextInputType.number,
            autofocus: true,
            onChanged: (val) => setState(() {
              _otp = val;
              _errorMessage = null;
            }),
            onCompleted: (pin) {
              setState(() => _otp = pin);
              _verifyOtp();
            },
          ),

          if (_errorMessage != null) ...[
            const SizedBox(height: 10),
            Text(
              _errorMessage!,
              style: AppTheme.lato(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                color: Colors.red,
              ),
            ),
          ],

          const SizedBox(height: 24),

          // Confirm Button
          SizedBox(
            width: double.infinity,
            height: 50,
            child: ElevatedButton(
              onPressed: _isLoading || _otp.length < 4 ? null : _verifyOtp,
              style: ElevatedButton.styleFrom(
                backgroundColor: AppTheme.primary,
                foregroundColor: Colors.black,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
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
                  : const Text(
                      'CONFIRM & COMPLETE DELIVERY',
                      style: TextStyle(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.4,
                        color: Colors.black,
                      ),
                    ),
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _verifyOtp() async {
    final cleanOtp = SessionService.sanitizeOtp(_otp);
    if (cleanOtp.length < 4 || _isLoading) return;
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    final orderId = widget.order['id'] ?? widget.order['order_id'];
    final result = await OrdersApi.verifyDeliveryOtp(orderId, cleanOtp);

    if (mounted) {
      setState(() => _isLoading = false);
      if (result['success'] == true) {
        CustomToast.show(
          context,
          result['message'] ?? 'Order verified & delivered successfully! 🎉',
          isSuccess: true,
        );
        Navigator.pop(context, true);
      } else {
        final errorMsg = result['message'] ?? 'Invalid OTP code';
        setState(() => _errorMessage = errorMsg);
        CustomToast.show(context, errorMsg, isError: true);
      }
    }
  }
}

