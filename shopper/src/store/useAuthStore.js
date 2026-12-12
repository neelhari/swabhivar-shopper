import { create } from 'zustand';
import api, { BACKEND_URL } from '../utils/api';
import { registerPushNotifications, unregisterPushNotifications } from '../services/pushNotificationService';
import { performGoogleLogin } from '../utils/socialAuth';
import { Capacitor } from '@capacitor/core';

const BACKEND = BACKEND_URL.replace('/api', '') || 'https://api.swabhivar.com';


export const useAuthStore = create((set, get) => ({
  user: null,
  token: localStorage.getItem('token') || null,
  addresses: [],
  orders: [],
  loading: false,
  error: null,

  signup: async (name, email, phone, password, referralCode = '') => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/auth/signup', { name, email, phone, password, referral_code: referralCode });
      set({ loading: false });
      return { success: true, message: data.message };
    } catch (err) {
      const error = err.response?.data?.error || 'Signup failed';
      set({ loading: false, error });
      return { success: false, error };
    }
  },

  resendSignupOtp: async (phone, email) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/auth/resend-otp', { phone, email });
      set({ loading: false });
      return { success: true, message: data.message };
    } catch (err) {
      const error = err.response?.data?.error || 'Failed to resend OTP';
      const retryAfter = err.response?.data?.retryAfter;
      set({ loading: false, error });
      return { success: false, error, retryAfter };
    }
  },

  verifyOtp: async (email, otp, phone = '') => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/auth/verify-otp', { email, phone, otp });
      localStorage.setItem('token', data.token);
      set({ token: data.token, user: data.user, loading: false });
      registerPushNotifications('customer');
      return { success: true };
    } catch (err) {
      const error = err.response?.data?.error || 'OTP verification failed';
      set({ loading: false, error });
      return { success: false, error };
    }
  },

  login: async (identifier, password) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/auth/login', { loginId: identifier, email: identifier, password });
      localStorage.setItem('token', data.token);
      set({ token: data.token, user: data.user, loading: false });
      registerPushNotifications('customer');
      return { success: true, role: data.user.role };
    } catch (err) {
      const error = err.response?.data?.error || 'Login failed';
      set({ loading: false, error });
      return { success: false, error };
    }
  },

  forgotPassword: async (email) => {
    set({ loading: true, error: null });
    try {
      await api.post('/auth/forgot-password', { email });
      set({ loading: false });
      return { success: true };
    } catch (err) {
      const error = err.response?.data?.error || 'Failed to send OTP';
      set({ loading: false, error });
      return { success: false, error };
    }
  },

  verifyResetOtp: async (email, otp) => {
    set({ loading: true, error: null });
    try {
      await api.post('/auth/verify-reset-otp', { email, otp });
      set({ loading: false });
      return { success: true };
    } catch (err) {
      const error = err.response?.data?.error || 'Invalid OTP';
      set({ loading: false, error });
      return { success: false, error };
    }
  },

  resetPassword: async (email, otp, newPassword) => {
    set({ loading: true, error: null });
    try {
      await api.post('/auth/reset-password', { email, otp, newPassword });
      set({ loading: false });
      return { success: true };
    } catch (err) {
      const error = err.response?.data?.error || 'Password reset failed';
      set({ loading: false, error });
      return { success: false, error };
    }
  },

  fetchProfile: async () => {
    if (!get().token) return;
    set({ loading: true });
    try {
      const { data } = await api.get('/auth/profile');
      set({ user: data.user, addresses: data.addresses, orders: data.orders, loading: false });
      registerPushNotifications('customer');
    } catch {
      set({ loading: false });
    }
  },

  updateProfile: async (name, phone) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.put('/auth/profile', { name, phone });
      set({ user: data.user, loading: false });
      return { success: true };
    } catch (err) {
      const error = err.response?.data?.error || 'Update failed';
      set({ loading: false, error });
      return { success: false, error };
    }
  },

  addAddress: async (addressData) => {
    try {
      const { data } = await api.post('/auth/address', addressData);
      set((state) => ({ addresses: [...state.addresses, data.address] }));
      return { success: true };
    } catch (err) {
      return { success: false, error: err.response?.data?.error || 'Failed to add address' };
    }
  },

  deleteAddress: async (id) => {
    try {
      await api.delete(`/auth/address/${id}`);
      set((state) => ({ addresses: state.addresses.filter((a) => a.id !== id) }));
    } catch {}
  },

  logout: () => {
    unregisterPushNotifications('customer');
    localStorage.removeItem('token');
    set({ user: null, token: null, addresses: [], orders: [] });
  },

  checkReferralCode: async (code) => {
    try {
      const { data } = await api.get(`/auth/referrer-info?code=${code}`);
      return { valid: true, name: data.name };
    } catch {
      return { valid: false };
    }
  },

  isLoggedIn: () => !!get().token,

  // Google OAuth - Native SocialLogin on Android/iOS, Web redirect on browser
  loginWithGoogle: async () => {
    if (Capacitor.isNativePlatform()) {
      set({ loading: true, error: null });
      try {
        const idToken = await performGoogleLogin();
        const { data } = await api.post('/auth/google', { idToken });
        localStorage.setItem('token', data.token);
        set({ token: data.token, user: data.user, loading: false });
        registerPushNotifications('customer');
        return { success: true, user: data.user };
      } catch (err) {
        set({ loading: false });
        const rawMsg = err?.message || err?.error || (typeof err === 'string' ? err : '');
        let error = 'Google login failed. Please try again.';
        if (/cancel|dismiss|abort|closed|user_cancel|cancelled|canceled|16/i.test(rawMsg)) {
          error = 'Google login was cancelled.';
        } else if (/network|offline|connect|internet|timeout|unavailable|econnrefused/i.test(rawMsg)) {
          error = 'Network error. Please check your internet connection.';
        } else if (err.response?.data?.error) {
          error = err.response.data.error;
        } else if (rawMsg && rawMsg !== '[object Object]') {
          error = rawMsg;
        }
        set({ error });
        return { success: false, error };
      }
    } else {
      window.location.href = `${BACKEND}/api/auth/google`;
    }
  },

  // Called on redirect back from Google with ?token=xxx in URL
  handleGoogleCallback: (token, user) => {
    localStorage.setItem('token', token);
    set({ token, user });
    registerPushNotifications('customer');
  },
}));
