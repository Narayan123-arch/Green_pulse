import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
  BackHandler,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft, Mail, Lock, User, Eye, EyeOff } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { loginUser, registerUser, loginWithGoogle } from '../services/api';

const logoIcon = require('../../assets/images/safacity-icon.png');

const GoogleLogo = () => (
  <Svg width={20} height={20} viewBox="0 0 48 48">
    <Path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.66 0 6.6 5.38 2.69 13.22l7.98 6.19C12.58 13.43 17.78 9.5 24 9.5z"
    />
    <Path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <Path
      fill="#FBBC05"
      d="M10.67 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24s.92 7.54 2.69 10.78l7.98-6.19z"
    />
    <Path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.22 0-11.42-3.93-13.33-9.91l-7.98 6.19C6.6 42.62 14.66 48 24 48z"
    />
  </Svg>
);

export default function AuthScreen() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Google Modal States
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [googleStep, setGoogleStep] = useState<'email' | 'otp'>('email');
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleOtp, setGoogleOtp] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Ensure back button always returns to landing page
  useEffect(() => {
    const backAction = () => {
      router.replace('/');
      return true;
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction
    );

    return () => backHandler.remove();
  }, [router]);

  const handleSubmit = async () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const cleanInput = email.trim();

    if (!cleanInput || !password) {
      Alert.alert('Validation Error', 'Please enter email/username and password.');
      return;
    }

    if (cleanInput.includes('@') && !emailRegex.test(cleanInput)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address (e.g. name@example.com).');
      return;
    }

    if (isSignUp) {
      if (!name) {
        Alert.alert('Validation Error', 'Please enter your full name.');
        return;
      }
      if (!confirmPassword) {
        Alert.alert('Validation Error', 'Please confirm your password.');
        return;
      }
      if (password !== confirmPassword) {
        Alert.alert('Validation Error', 'Passwords do not match.');
        return;
      }
    }

    setLoading(true);
    try {
      if (isSignUp) {
        // Register user with Django Backend
        await registerUser(name, email, password, confirmPassword, 'citizen');
        setLoading(false);
        setIsSignUp(false);
        setPassword('');
        setConfirmPassword('');
        Alert.alert(
          'Registration Successful',
          'Your account has been created successfully! Please sign in with your credentials.'
        );
      } else {
        // Login existing user
        await loginUser(email, password);
        setLoading(false);
        router.replace('/cit');
      }
    } catch (error: any) {
      setLoading(false);
      Alert.alert('Authentication Failed', error?.message || 'Something went wrong. Please check your connection.');
    }
  };

  const handleGoogleAuth = () => {
    setGoogleEmail(email && email.includes('@') ? email.trim() : '');
    setGoogleOtp('');
    setGoogleStep('email');
    setShowGoogleModal(true);
  };

  const handleGoogleEmailSubmit = async () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const trimmed = googleEmail.trim();
    if (!trimmed || !emailRegex.test(trimmed)) {
      Alert.alert('Invalid Email', 'Please enter a valid Google email address.');
      return;
    }

    setGoogleLoading(true);
    try {
      const payload = {
        email: trimmed,
        id_token: `mock_id_token_${trimmed}`,
        name: name || trimmed.split('@')[0]
      };

      const result = await loginWithGoogle(payload);
      if (result.requires_verification) {
        setGoogleLoading(false);
        setGoogleEmail(result.email || trimmed);
        setGoogleStep('otp');
      } else {
        setGoogleLoading(false);
        setShowGoogleModal(false);
        router.replace('/cit');
      }
    } catch (err: any) {
      setGoogleLoading(false);
      Alert.alert('Google Sign-In Failed', err?.message || 'Failed to authenticate with Google.');
    }
  };

  const handleGoogleOtpSubmit = async () => {
    const trimmedOtp = googleOtp.trim();
    if (!trimmedOtp || trimmedOtp.length !== 6) {
      Alert.alert('Invalid Code', 'Please enter the 6-digit verification code.');
      return;
    }

    setGoogleLoading(true);
    try {
      await loginWithGoogle({
        email: googleEmail.trim(),
        otp: trimmedOtp
      });
      setGoogleLoading(false);
      setShowGoogleModal(false);
      router.replace('/cit');
    } catch (err: any) {
      setGoogleLoading(false);
      Alert.alert('Verification Failed', err?.message || 'Invalid verification code. Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#030712" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >

        {/* Back Button */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.replace('/')}
          activeOpacity={0.8}
        >
          <ArrowLeft size={20} color="#94A3B8" />
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>

        {/* Header / Brand */}
        <View style={styles.header}>
          <Image
            source={logoIcon}
            style={styles.brandLogo}
            resizeMode="contain"
          />
          <Text style={styles.title}>
            {isSignUp ? 'Create Account' : 'Welcome Back'}
          </Text>
          <Text style={styles.subtitle}>
            {isSignUp
              ? 'Join SafaCity to map waste and clean communities.'
              : 'Sign in to help keep Nepal clean.'}
          </Text>
        </View>

        {/* Google Authentication Button */}
        <TouchableOpacity
          style={styles.googleButton}
          onPress={handleGoogleAuth}
          disabled={googleLoading || loading}
          activeOpacity={0.85}
        >
          {googleLoading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <GoogleLogo />
              <Text style={styles.googleButtonText}>
                {isSignUp ? 'Sign Up with Google' : 'Continue with Google'}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* Divider */}
        <View style={styles.dividerContainer}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or continue with email</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Auth Form */}
        <View style={styles.form}>
          {isSignUp && (
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Full Name</Text>
              <View style={styles.inputWrapper}>
                <User size={18} color="#64748B" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Enter your full name"
                  placeholderTextColor="#475569"
                  value={name}
                  onChangeText={setName}
                />
              </View>
            </View>
          )}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>{isSignUp ? 'Email Address' : 'Email or Username'}</Text>
            <View style={styles.inputWrapper}>
              <Mail size={18} color="#64748B" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder={isSignUp ? "name@example.com" : "name@example.com or username"}
                placeholderTextColor="#475569"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.inputWrapper}>
              <Lock size={18} color="#64748B" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor="#475569"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeIcon}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                activeOpacity={0.7}
              >
                {showPassword ? (
                  <Eye size={20} color="#10B981" />
                ) : (
                  <EyeOff size={20} color="#64748B" />
                )}
              </TouchableOpacity>
            </View>
          </View>

          {isSignUp && (
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Confirm Password</Text>
              <View style={styles.inputWrapper}>
                <Lock size={18} color="#64748B" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor="#475569"
                  secureTextEntry={!showConfirmPassword}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                />
                <TouchableOpacity
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  style={styles.eyeIcon}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  activeOpacity={0.7}
                >
                  {showConfirmPassword ? (
                    <Eye size={20} color="#10B981" />
                  ) : (
                    <EyeOff size={20} color="#64748B" />
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Submit Button */}
          <TouchableOpacity
            style={styles.submitButton}
            onPress={handleSubmit}
            disabled={loading || googleLoading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#030712" />
            ) : (
              <Text style={styles.submitButtonText}>
                {isSignUp ? 'Sign Up' : 'Sign In'}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Toggle Login/Signup */}
        <View style={styles.toggleContainer}>
          <Text style={styles.toggleText}>
            {isSignUp ? 'Already have an account? ' : "Don't have an account? "}
          </Text>
          <TouchableOpacity onPress={() => setIsSignUp(!isSignUp)}>
            <Text style={styles.toggleAccent}>
              {isSignUp ? 'Sign In' : 'Sign Up'}
            </Text>
          </TouchableOpacity>
        </View>

        </ScrollView>
      </KeyboardAvoidingView>

      {/* Google Sign-In Modal */}
      <Modal
        visible={showGoogleModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setShowGoogleModal(false);
          setGoogleLoading(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitle}>
                <GoogleLogo />
                <Text style={styles.modalTitle}>Sign in with Google</Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setShowGoogleModal(false);
                  setGoogleLoading(false);
                }}
                style={styles.modalCloseButton}
              >
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            {googleStep === 'email' ? (
              <View style={styles.modalBody}>
                <Text style={styles.modalSubtitle}>
                  Enter your Google email address to continue to SafaCity:
                </Text>
                <View style={styles.inputWrapper}>
                  <Mail size={18} color="#64748B" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="you@gmail.com"
                    placeholderTextColor="#475569"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoFocus
                    value={googleEmail}
                    onChangeText={setGoogleEmail}
                  />
                </View>

                <TouchableOpacity
                  style={styles.submitButton}
                  onPress={handleGoogleEmailSubmit}
                  disabled={googleLoading}
                >
                  {googleLoading ? (
                    <ActivityIndicator color="#030712" />
                  ) : (
                    <Text style={styles.submitButtonText}>Continue</Text>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.modalBody}>
                <Text style={styles.modalSubtitle}>
                  Enter 6-digit confirmation code sent to{' '}
                  <Text style={{ color: '#10B981', fontWeight: '700' }}>{googleEmail}</Text>:
                </Text>
                <View style={styles.inputWrapper}>
                  <Lock size={18} color="#64748B" style={styles.inputIcon} />
                  <TextInput
                    style={[styles.input, { letterSpacing: 6, fontSize: 18, fontWeight: '700' }]}
                    placeholder="123456"
                    placeholderTextColor="#475569"
                    keyboardType="number-pad"
                    maxLength={6}
                    autoFocus
                    value={googleOtp}
                    onChangeText={setGoogleOtp}
                  />
                </View>

                <TouchableOpacity
                  style={styles.submitButton}
                  onPress={handleGoogleOtpSubmit}
                  disabled={googleLoading}
                >
                  {googleLoading ? (
                    <ActivityIndicator color="#030712" />
                  ) : (
                    <Text style={styles.submitButtonText}>Confirm & Sign In</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setGoogleStep('email')}
                  style={{ marginTop: 12, alignItems: 'center' }}
                >
                  <Text style={{ color: '#94A3B8', fontSize: 13 }}>← Change Email</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030712',
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 80,
    paddingTop: 12,
    flexGrow: 1,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingRight: 12,
    marginBottom: 24,
  },
  backButtonText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '600',
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  brandLogo: {
    width: 56,
    height: 56,
    borderRadius: 12,
    marginBottom: 16,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 20,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    height: 48,
    gap: 12,
    marginBottom: 20,
  },
  googleButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#1E293B',
  },
  dividerText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '500',
  },
  form: {
    gap: 20,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '600',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15,
  },
  eyeIcon: {
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButton: {
    backgroundColor: '#10B981',
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  submitButtonText: {
    color: '#030712',
    fontSize: 16,
    fontWeight: '700',
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 28,
  },
  toggleText: {
    color: '#64748B',
    fontSize: 14,
  },
  toggleAccent: {
    color: '#34D399',
    fontSize: 14,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#0F172A',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalHeaderTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalCloseButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '700',
  },
  modalBody: {
    gap: 14,
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    lineHeight: 18,
  },
});