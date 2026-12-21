/// 🌐 Centralized API & Server Configuration for Delivery App
class ApiConfig {
  // Backend hosted on Vercel
  static const String domain = 'swinzy-backend.vercel.app';
  static const String scheme = 'https';
  static const String wsScheme = 'wss';

  static const String baseUrl = '$scheme://$domain/api';
  static const String baseWsUrl = '$wsScheme://$domain/ws';

  static const String orders = '$baseUrl/orders/';
  static const String kitchen = '$baseUrl/kitchen/';
  static const String vendors = '$baseUrl/vendors/';
  static const String users = '$baseUrl/users/';

  static const String vendorLogin = '$baseUrl/vendors/login/';
  static const String userLoginRegister = '$baseUrl/login-register/';
  static const String googleLogin = '$baseUrl/google-login/';
  static const String sendMobileOtp = '$baseUrl/send-mobile-otp/';
  static const String verifyMobileOtp = '$baseUrl/verify-mobile-otp/';

  static const String adsConfig = '$baseUrl/ads/config/';
  static const String adsTrack = '$baseUrl/ads/track/';
}
