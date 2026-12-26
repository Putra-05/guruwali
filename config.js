// =====================================================================
// KONFIGURASI SUPABASE - GURU WALI KU
// Ganti nilai di bawah dengan Project URL dan Anon Public Key dari
// Dashboard Supabase -> Project Settings -> API
// =====================================================================
window.APP_CONFIG = {
  SUPABASE_URL: "https://zcyfomucifuwxzxnoxtn.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_Nc3D2t31ypsN8cDgjmXnRQ_vGMxIRGk",
  STORAGE_BUCKET: "pakguruwali-media",
  APP_VERSION: "1.0.0",
  APP_COPYRIGHT: "Versi 1.0.0 © 2026 GaoEdu - Alma'ruf Putra,S.Pd",
  // Jika URL belum diganti, aplikasi otomatis berjalan dalam mode Offline/Demo Lokal
  isConfigured: function () {
    return (
      this.SUPABASE_URL &&
      !this.SUPABASE_URL.includes("YOUR_PROJECT_ID") &&
      this.SUPABASE_ANON_KEY &&
      !this.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE_ANON_KEY")
    );
  },
};
