import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  ActivityIndicator,
  Alert,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { Mail, Lock, Recycle, User, RefreshCw, Clock, X } from 'lucide-react-native';

// Replace with your actual API host (e.g., http://10.0.2.2:8000/api for Android emulator)
const API_BASE_URL = 'http://10.0.2.2:8000/api';

export default function AuthScreen() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<'signin' | 'signup' | 'forgot_request' | 'forgot_reset'>('signin');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  // Password Recovery States
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');

  // OTP Countdown Timer
  const [otpCountdown, setOtpCountdown] = useState(0);

  // Google Login States
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // Countdown timer effect
  useEffect(() => {
    if (otpCountdown <= 0) return;
    const timer = setInterval(() => {
      setOtpCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [otpCountdown]);

  const formatCountdown = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleSubmit = async () => {
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (activeTab === 'signup') {
        if (password !== password2) {
          setError('Passwords do not match');
          setLoading(false);
          return;
        }

        const response = await fetch(`${API_BASE_URL}/register/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, email, password, password2, role: 'citizen' }),
        });

        const data = await response.json();

        if (response.ok) {
          setSuccess('Registration successful! Please sign in with your username.');
          setActiveTab('signin');
          setPassword('');
          setPassword2('');
        } else {
          if (typeof data === 'object') {
            const errorMsg = Object.entries(data)
              .map(([key, val]) => `${key}: ${Array.isArray(val) ? val.join(', ') : val}`)
              .join(' | ');
            setError(errorMsg || 'Registration failed');
          } else {
            setError(data || 'Registration failed');
          }
        }
      } else {
        const response = await fetch(`${API_BASE_URL}/login/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        });

        const tokenData = await response.json();

        if (!response.ok) {
          setError(tokenData.detail || 'Invalid username or password');
          setLoading(false);
          return;
        }

        await AsyncStorage.setItem('accessToken', tokenData.access);
        await AsyncStorage.setItem('refreshToken', tokenData.refresh);

        const profileResponse = await fetch(`${API_BASE_URL}/profile/`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${tokenData.access}`,
            'Content-Type': 'application/json',
          },
        });

        if (!profileResponse.ok) {
          setError('Failed to retrieve user profile credentials');
          setLoading(false);
          return;
        }

        const profileData = await profileResponse.json();
        await AsyncStorage.setItem('userRole', profileData.role);
        await AsyncStorage.setItem('username', profileData.username);

        if (profileData.role === 'admin') {
          router.replace('/admin');
        } else {
          router.replace('/dashboard');
        }
      }
    } catch (err) {
      console.error('Auth error:', err);
      setError('Cannot connect to backend server. Is Django running?');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOTP = useCallback(async () => {
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/forgot-password/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: recoveryEmail }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('✅ OTP sent! Check your email inbox (including spam).');
        setActiveTab('forgot_reset');
        setOtpCountdown(600);
      } else {
        setError(data.error || data.detail || 'Failed to send reset code.');
      }
    } catch (err) {
      console.error(err);
      setError('Cannot connect to backend server. Is Django running?');
    } finally {
      setLoading(false);
    }
  }, [recoveryEmail]);

  const handleResetPassword = async () => {
    setError('');
    setSuccess('');

    if (newPassword !== newPasswordConfirm) {
      setError('Passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/reset-password/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: recoveryEmail,
          otp,
          new_password: newPassword,
          new_password_confirm: newPasswordConfirm,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(data.message || 'Password reset successful! Please sign in.');
        setActiveTab('signin');
        setOtp('');
        setNewPassword('');
        setNewPasswordConfirm('');
        setOtpCountdown(0);
      } else {
        setError(data.error || data.detail || 'Failed to reset password.');
      }
    } catch (err) {
      console.error(err);
      setError('Cannot connect to backend server. Is Django running?');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async (googleEmail: string) => {
    setError('');
    setSuccess('');
    setLoading(true);
    setShowGoogleModal(false);

    try {
      const response = await fetch(`${API_BASE_URL}/google/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id_token: `mock_id_token_${googleEmail}` }),
      });

      const tokenData = await response.json();

      if (!response.ok) {
        setError(tokenData.error || tokenData.detail || 'Google Sign-In failed');
        setLoading(false);
        return;
      }

      await AsyncStorage.setItem('accessToken', tokenData.tokens.access);
      await AsyncStorage.setItem('refreshToken', tokenData.tokens.refresh);
      await AsyncStorage.setItem('userRole', tokenData.user.role);
      await AsyncStorage.setItem('username', tokenData.user.username);

      if (tokenData.user.role === 'admin') {
        router.replace('/admin');
      } else {
        router.replace('/dashboard');
      }
    } catch (err) {
      console.error('Google Auth error:', err);
      setError('Cannot connect to backend server. Is Django running?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.headerContainer}>
            <View style={styles.logoBadge}>
              <Recycle color="#FFFFFF" size={32} strokeWidth={2.5} />
            </View>
            <Text style={styles.title}>SafaCity</Text>
            <Text style={styles.subtitle}>Connecting citizens to cleaner cities</Text>
          </View>

          {/* Form Card */}
          <View style={styles.card}>
            {(activeTab === 'signin' || activeTab === 'signup') && (
              <View style={styles.tabSwitcher}>
                <TouchableOpacity
                  style={[styles.tabButton, activeTab === 'signin' && styles.activeTab]}
                  onPress={() => { setActiveTab('signin'); setError(''); setSuccess(''); }}
                >
                  <Text style={[styles.tabText, activeTab === 'signin' && styles.activeTabText]}>Sign In</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.tabButton, activeTab === 'signup' && styles.activeTab]}
                  onPress={() => { setActiveTab('signup'); setError(''); setSuccess(''); }}
                >
                  <Text style={[styles.tabText, activeTab === 'signup' && styles.activeTabText]}>Sign Up</Text>
                </TouchableOpacity>
              </View>
            )}

            {!!error && <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View>}
            {!!success && <View style={styles.successBox}><Text style={styles.successText}>{success}</Text></View>}

            {/* Sign In & Sign Up Form */}
            {(activeTab === 'signin' || activeTab === 'signup') && (
              <View style={styles.formGroup}>
                <Text style={styles.label}>Username</Text>
                <View style={styles.inputWrapper}>
                  <User color="#9CA3AF" size={20} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={username}
                    onChangeText={setUsername}
                    placeholder="Enter your username"
                    placeholderTextColor="#9CA3AF"
                    autoCapitalize="none"
                  />
                </View>

                {activeTab === 'signup' && (
                  <>
                    <Text style={styles.label}>Email</Text>
                    <View style={styles.inputWrapper}>
                      <Mail color="#9CA3AF" size={20} style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        value={email}
                        onChangeText={setEmail}
                        placeholder="you@example.com"
                        placeholderTextColor="#9CA3AF"
                        keyboardType="email-address"
                        autoCapitalize="none"
                      />
                    </View>
                  </>
                )}

                <Text style={styles.label}>Password</Text>
                <View style={styles.inputWrapper}>
                  <Lock color="#9CA3AF" size={20} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Enter your password"
                    placeholderTextColor="#9CA3AF"
                    secureTextEntry
                  />
                </View>

                {activeTab === 'signin' && (
                  <View style={styles.rowBetween}>
                    <TouchableOpacity
                      style={styles.checkboxRow}
                      onPress={() => setRememberMe(!rememberMe)}
                    >
                      <View style={[styles.checkbox, rememberMe && styles.checkboxActive]} />
                      <Text style={styles.checkboxLabel}>Remember Me</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => { setActiveTab('forgot_request'); setError(''); setSuccess(''); }}
                    >
                      <Text style={styles.linkText}>Forgot Password?</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {activeTab === 'signup' && (
                  <>
                    <Text style={styles.label}>Confirm Password</Text>
                    <View style={styles.inputWrapper}>
                      <Lock color="#9CA3AF" size={20} style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        value={password2}
                        onChangeText={setPassword2}
                        placeholder="Confirm your password"
                        placeholderTextColor="#9CA3AF"
                        secureTextEntry
                      />
                    </View>
                  </>
                )}

                <TouchableOpacity
                  style={[styles.primaryButton, loading && { opacity: 0.6 }]}
                  onPress={handleSubmit}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFF" />
                  ) : (
                    <Text style={styles.primaryButtonText}>
                      {activeTab === 'signin' ? 'Sign In' : 'Sign Up'}
                    </Text>
                  )}
                </TouchableOpacity>

                {/* Divider */}
                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>OR</Text>
                  <View style={styles.dividerLine} />
                </View>

                {/* Google Button */}
                <TouchableOpacity
                  style={styles.googleButton}
                  onPress={() => setShowGoogleModal(true)}
                >
                  <Text style={styles.googleButtonText}>Continue with Google</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Request OTP */}
            {activeTab === 'forgot_request' && (
              <View style={styles.formGroup}>
                <Text style={styles.sectionTitle}>Recover Password</Text>
                <Text style={styles.sectionSubtitle}>
                  Enter your email address and we'll send you a 6-digit OTP code to verify.
                </Text>

                <Text style={styles.label}>Email Address</Text>
                <View style={styles.inputWrapper}>
                  <Mail color="#9CA3AF" size={20} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={recoveryEmail}
                    onChangeText={setRecoveryEmail}
                    placeholder="you@example.com"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                <TouchableOpacity
                  style={[styles.primaryButton, loading && { opacity: 0.6 }]}
                  onPress={handleRequestOTP}
                  disabled={loading}
                >
                  {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryButtonText}>Send Reset Code</Text>}
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => { setActiveTab('signin'); setError(''); setSuccess(''); }}
                  style={{ marginTop: 12 }}
                >
                  <Text style={[styles.linkText, { textAlign: 'center' }]}>Back to Sign In</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Reset Password */}
            {activeTab === 'forgot_reset' && (
              <View style={styles.formGroup}>
                <Text style={styles.sectionTitle}>Enter OTP & Reset</Text>
                <Text style={styles.sectionSubtitle}>
                  A 6-digit code was sent to <Text style={{ color: '#059669', fontWeight: 'bold' }}>{recoveryEmail}</Text>.
                </Text>

                <View style={styles.timerBadge}>
                  <Clock color="#047857" size={14} />
                  <Text style={styles.timerText}>
                    {otpCountdown > 0
                      ? `OTP expires in ${formatCountdown(otpCountdown)}`
                      : 'OTP expired — please request a new one'}
                  </Text>
                </View>

                <Text style={styles.label}>6-Digit Verification Code</Text>
                <TextInput
                  style={[styles.input, styles.otpInput]}
                  value={otp}
                  onChangeText={(val) => setOtp(val.replace(/\D/g, ''))}
                  placeholder="123456"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="number-pad"
                  maxLength={6}
                />

                <Text style={styles.label}>New Password</Text>
                <View style={styles.inputWrapper}>
                  <Lock color="#9CA3AF" size={20} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    placeholder="At least 6 characters"
                    placeholderTextColor="#9CA3AF"
                    secureTextEntry
                  />
                </View>

                <Text style={styles.label}>Confirm New Password</Text>
                <View style={styles.inputWrapper}>
                  <Lock color="#9CA3AF" size={20} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={newPasswordConfirm}
                    onChangeText={setNewPasswordConfirm}
                    placeholder="Confirm new password"
                    placeholderTextColor="#9CA3AF"
                    secureTextEntry
                  />
                </View>

                <TouchableOpacity
                  style={[styles.primaryButton, (loading || otpCountdown === 0) && { opacity: 0.6 }]}
                  onPress={handleResetPassword}
                  disabled={loading || otpCountdown === 0}
                >
                  {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryButtonText}>Reset Password</Text>}
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={loading || otpCountdown > 540}
                  onPress={handleRequestOTP}
                  style={styles.resendBtn}
                >
                  <RefreshCw color="#059669" size={14} />
                  <Text style={styles.resendText}>
                    {otpCountdown > 540 ? `Resend available in ${formatCountdown(otpCountdown - 540)}` : 'Resend OTP'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => { setActiveTab('forgot_request'); setError(''); setSuccess(''); setOtpCountdown(0); }}
                  style={{ marginTop: 8 }}
                >
                  <Text style={{ textAlign: 'center', color: '#9CA3AF', fontSize: 12 }}>← Back to enter email</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Footer Note */}
          <Text style={styles.footerNote}>Reporting waste made easy for a cleaner Nepal</Text>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Google Sign In Modal */}
      <Modal visible={showGoogleModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Sign in with Google</Text>
              <TouchableOpacity onPress={() => setShowGoogleModal(false)}>
                <X color="#9CA3AF" size={20} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.accountOption}
              onPress={() => handleGoogleLogin('narayan.dev@gmail.com')}
            >
              <View style={[styles.avatar, { backgroundColor: '#059669' }]}><Text style={styles.avatarText}>N</Text></View>
              <View>
                <Text style={styles.accountName}>Narayan Dev</Text>
                <Text style={styles.accountEmail}>narayan.dev@gmail.com</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.accountOption}
              onPress={() => handleGoogleLogin('citizen.test@gmail.com')}
            >
              <View style={[styles.avatar, { backgroundColor: '#3B82F6' }]}><Text style={styles.avatarText}>C</Text></View>
              <View>
                <Text style={styles.accountName}>Test Citizen</Text>
                <Text style={styles.accountEmail}>citizen.test@gmail.com</Text>
              </View>
            </TouchableOpacity>

            <View style={styles.customInputContainer}>
              <Text style={{ fontSize: 12, color: '#4B5563', marginBottom: 4 }}>Use custom email:</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput
                  style={[styles.input, { flex: 1, paddingVertical: 6 }]}
                  value={customGoogleEmail}
                  onChangeText={setCustomGoogleEmail}
                  placeholder="name@example.com"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  style={styles.customLoginBtn}
                  onPress={() => {
                    if (customGoogleEmail && customGoogleEmail.includes('@')) {
                      handleGoogleLogin(customGoogleEmail);
                    } else {
                      Alert.alert('Invalid Email', 'Please enter a valid email address');
                    }
                  }}
                >
                  <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 12 }}>Login</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#EBFBF5' },
  scrollContent: { padding: 20, alignItems: 'center', justifyContent: 'center' },
  headerContainer: { alignItems: 'center', marginVertical: 20 },
  logoBadge: { width: 56, height: 56, backgroundColor: '#059669', borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  title: { fontSize: 28, fontWeight: '800', color: '#0D2434' },
  subtitle: { fontSize: 14, color: '#475569', marginTop: 4 },
  card: { width: '100%', backgroundColor: '#FFFFFF', borderRadius: 24, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 3 },
  tabSwitcher: { flexDirection: 'row', backgroundColor: '#F1F5F9', borderRadius: 12, padding: 4, marginBottom: 20 },
  tabButton: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  activeTab: { backgroundColor: '#FFFFFF' },
  tabText: { fontSize: 14, fontWeight: '600', color: '#6B7280' },
  activeTabText: { color: '#059669' },
  errorBox: { backgroundColor: '#FEF2F2', borderColor: '#FECACA', borderWidth: 1, padding: 10, borderRadius: 8, marginBottom: 12 },
  errorText: { color: '#B91C1C', fontSize: 12, fontWeight: '600' },
  successBox: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0', borderWidth: 1, padding: 10, borderRadius: 8, marginBottom: 12 },
  successText: { color: '#047857', fontSize: 12, fontWeight: '600' },
  formGroup: { width: '100%' },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6, marginTop: 10 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 12, paddingHorizontal: 12, backgroundColor: '#FFFFFF' },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, height: 44, color: '#111827', fontSize: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center' },
  checkbox: { width: 16, height: 16, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 4, marginRight: 8 },
  checkboxActive: { backgroundColor: '#059669', borderColor: '#059669' },
  checkboxLabel: { fontSize: 12, color: '#6B7280' },
  linkText: { fontSize: 12, color: '#059669', fontWeight: '600' },
  primaryButton: { backgroundColor: '#059669', borderRadius: 12, height: 48, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  primaryButtonText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#E5E7EB' },
  dividerText: { marginHorizontal: 10, fontSize: 12, color: '#9CA3AF', fontWeight: '600' },
  googleButton: { borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 12, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  googleButtonText: { color: '#374151', fontWeight: '600', fontSize: 14 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#0D2434', textAlign: 'center' },
  sectionSubtitle: { fontSize: 12, color: '#6B7280', textAlign: 'center', marginTop: 4, marginBottom: 12 },
  timerBadge: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#ECFDF5', paddingVertical: 6, borderRadius: 8, marginBottom: 10 },
  timerText: { fontSize: 12, color: '#047857', fontWeight: '600' },
  otpInput: { textAlign: 'center', letterSpacing: 8, fontSize: 20, fontWeight: 'bold' },
  resendBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 12 },
  resendText: { color: '#059669', fontSize: 12, fontWeight: '600' },
  footerNote: { fontSize: 12, color: '#64748B', marginTop: 20, textAlign: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#FFF', borderRadius: 24, padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 16, fontWeight: 'bold', color: '#1F2937' },
  accountOption: { flexDirection: 'row', alignItems: 'center', padding: 10, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, marginBottom: 10 },
  avatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  avatarText: { color: '#FFF', fontWeight: 'bold' },
  accountName: { fontSize: 14, fontWeight: '600', color: '#1F2937' },
  accountEmail: { fontSize: 12, color: '#6B7280' },
  customInputContainer: { padding: 10, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, marginTop: 4 },
  customLoginBtn: { backgroundColor: '#059669', borderRadius: 8, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center' },
});