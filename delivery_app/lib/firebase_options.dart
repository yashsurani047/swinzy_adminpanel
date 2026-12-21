import 'package:firebase_core/firebase_core.dart' show FirebaseOptions;
import 'package:flutter/foundation.dart'
    show TargetPlatform, defaultTargetPlatform, kIsWeb;

class DefaultFirebaseOptions {
  static FirebaseOptions get currentPlatform {
    if (kIsWeb) {
      throw UnsupportedError('Web platform is not configured for Firebase.');
    }
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return android;
      case TargetPlatform.iOS:
        return ios;
      case TargetPlatform.macOS:
        return ios;
      default:
        throw UnsupportedError(
          'DefaultFirebaseOptions are not supported for this platform.',
        );
    }
  }

  static const FirebaseOptions android = FirebaseOptions(
    apiKey: 'AIzaSyDfRgzLB09bTe_cjvvqFgKNwWRkm4tK7yE',
    appId: '1:1047883315113:android:2777c20fc1a91cbb2d36b8',
    messagingSenderId: '1047883315113',
    projectId: 'tiffinbites',
    storageBucket: 'tiffinbites.firebasestorage.app',
  );

  static const FirebaseOptions ios = FirebaseOptions(
    apiKey: 'AIzaSyBAVP8OcYFHiJAPamXONek20Nhxb8sqE-Y',
    appId: '1:1047883315113:ios:e1617a90c8694e172d36b8',
    messagingSenderId: '1047883315113',
    projectId: 'tiffinbites',
    storageBucket: 'tiffinbites.firebasestorage.app',
    iosBundleId: 'com.swinzy.delivery',
  );
}
