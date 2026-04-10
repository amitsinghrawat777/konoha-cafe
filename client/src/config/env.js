const config = {
  apiUrl: import.meta.env.VITE_API_URL /*||'http://localhost:5000/api'*/,
  socketUrl: import.meta.env.VITE_SOCKET_URL /*|| 'http://localhost:5000'*/,
  razorpayKeyId: import.meta.env.VITE_RAZORPAY_KEY_ID || '',
  tailwindCdnUrl: import.meta.env.VITE_TAILWIND_CDN_URL /*|| 'https://cdn.tailwindcss.com'*/,
  restaurantCoverImageUrl:
    import.meta.env.VITE_RESTAURANT_COVER_IMAGE_URL
    || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400&q=80',
  invoiceLogoPlaceholder: import.meta.env.VITE_INVOICE_LOGO_PLACEHOLDER || 'Enter logo URL',
  appName: import.meta.env.VITE_APP_NAME || 'ServeOS',
  appVersion: import.meta.env.VITE_APP_VERSION || '1.0.0',
  firebase: {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
  },
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID,
};

export default config;
