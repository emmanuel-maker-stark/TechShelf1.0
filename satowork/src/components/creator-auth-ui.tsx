import { api } from '../../convex/_generated/api';
import { useCreatorAuth } from '@/providers/creator-auth-provider';
import { useMutation, useQuery } from 'convex/react';
import { router, useLocalSearchParams } from 'expo-router';
import * as ExpoLinking from 'expo-linking';
import {
  ArrowLeft, CircleAlert, CircleCheck, Eye, EyeOff, LockKeyhole, ShieldCheck,
  UserRound,
} from 'lucide-react-native';
import { createElement, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Linking, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TECHSHELF_APP_FRAME_ASPECT } from '@/constants/app-frame';
import { useSafeBack } from '@/hooks/use-safe-back';

type Availability = {
  authenticationConfigured: boolean;
  emailDeliveryEnabled: boolean;
  emailTestMode: boolean;
  sender: string;
  testRecipient: string | null;
};

const colors = {
  background: '#020b16',
  panel: '#061625',
  panelBorder: '#17354e',
  text: '#f3f6fb',
  secondary: '#aebed0',
  muted: '#8194a8',
  cyan: '#08d5e8',
  blue: '#078fcf',
  errorBg: '#321d28',
  error: '#ffd0d3',
  successBg: '#082b2c',
  success: '#7cf0d0',
};

function authCallback(path: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `${window.location.origin}/${path.replace(/^\//, '')}`;
  }
  return ExpoLinking.createURL(path.replace(/^\//, ''));
}

function CreatorAuthRoute({
  title,
  fallback = '/creator-studio',
  children,
}: PropsWithChildren<{ title: string; fallback?: '/creator-studio' | '/creator-sign-in' }>) {
  const { width, height } = useWindowDimensions();
  const frameWidth = Platform.OS === 'web' ? Math.min(width, height * TECHSHELF_APP_FRAME_ASPECT) : width;
  const safeBack = useSafeBack(fallback);
  const { authClient } = useCreatorAuth();

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={[styles.screen, { width: Math.max(0, frameWidth - 32) }]}>
        <KeyboardAvoidingView
          style={styles.keyboard}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={safeBack}
              style={styles.headerButton}>
              <ArrowLeft color={colors.text} size={22} />
            </Pressable>
            <Text numberOfLines={1} style={styles.headerTitle}>{title}</Text>
            <View style={styles.headerButton} />
          </View>
          {authClient ? (
            <AuthAvailabilityContent>{children}</AuthAvailabilityContent>
          ) : (
            <ScrollView contentContainerStyle={styles.content}>
              <ConfigurationCard
                title="Creator service unavailable"
                message="Creator authentication is not connected in this build. You can continue using TechShelf in learner mode." />
              <ActionButton label="Return to learner Profile" onPress={() => router.replace('/profile')} variant="secondary" />
            </ScrollView>
          )}
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
}

function AuthAvailabilityContent({ children }: PropsWithChildren) {
  const availability = useQuery(api.auth.getCreatorAuthAvailability) as Availability | undefined;
  if (availability === undefined) {
    return <View style={styles.loadingState}><ActivityIndicator color={colors.cyan} /><Text style={styles.loadingText}>Connecting to Creator Studio…</Text></View>;
  }
  if (!availability.authenticationConfigured) {
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <ConfigurationCard title="Creator service unavailable" message="The secure authentication service is not fully configured. Learner mode remains available." />
        <ActionButton label="Return to learner Profile" onPress={() => router.replace('/profile')} variant="secondary" />
      </ScrollView>
    );
  }
  return <>{children}</>;
}

function CreatorAuthShell({ children, title = 'Creator Studio', fallback }: PropsWithChildren<{ title?: string; fallback?: '/creator-studio' | '/creator-sign-in' }>) {
  return <CreatorAuthRoute title={title} fallback={fallback}>{children}</CreatorAuthRoute>;
}

function PageContent({ children }: PropsWithChildren) {
  return <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>;
}

function FormGroup({ children, onSubmit }: PropsWithChildren<{ onSubmit: () => void }>) {
  if (Platform.OS !== 'web') return <View style={styles.form}>{children}</View>;
  return createElement('form', {
    onSubmit: (event) => { event.preventDefault(); onSubmit(); },
    style: { display: 'flex', flexDirection: 'column', gap: 14, marginTop: 3 },
  }, children);
}

function Eyebrow({ children }: PropsWithChildren) {
  return <Text style={styles.eyebrow}>{children}</Text>;
}

function Intro({ title, description }: { title: string; description: string }) {
  return <View style={styles.intro}><Text style={styles.title}>{title}</Text><Text style={styles.description}>{description}</Text></View>;
}

function ConfigurationCard({ title, message }: { title: string; message: string }) {
  return (
    <View accessibilityRole="summary" style={styles.configurationCard}>
      <CircleAlert color={colors.cyan} size={19} />
      <View style={styles.flexCopy}><Text style={styles.configurationTitle}>{title}</Text><Text style={styles.configurationText}>{message}</Text></View>
    </View>
  );
}

function StatusMessage({ message, tone = 'error' }: { message: string; tone?: 'error' | 'success' }) {
  const isError = tone === 'error';
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.statusMessage, isError ? styles.errorBox : styles.successBox]}>
      {isError ? <CircleAlert color={colors.error} size={16} /> : <CircleCheck color={colors.success} size={16} />}
      <Text style={isError ? styles.errorText : styles.successText}>{message}</Text>
    </View>
  );
}

function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  autoCapitalize = 'none',
  autoComplete,
  textContentType,
  secureTextEntry,
  helper,
  onSubmitEditing,
  returnKeyType,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  keyboardType?: 'default' | 'email-address';
  autoCapitalize?: 'none' | 'words' | 'sentences';
  autoComplete?: 'name' | 'email' | 'new-password' | 'current-password';
  textContentType?: 'name' | 'emailAddress' | 'newPassword' | 'password';
  secureTextEntry?: boolean;
  helper?: string;
  onSubmitEditing?: () => void;
  returnKeyType?: 'next' | 'done' | 'go';
}) {
  const [visible, setVisible] = useState(false);
  const isPassword = Boolean(secureTextEntry);
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.inputRow}>
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          textContentType={textContentType}
          secureTextEntry={isPassword && !visible}
          onSubmitEditing={onSubmitEditing}
          returnKeyType={returnKeyType}
          style={styles.input}
          selectionColor={colors.cyan}
          autoCorrect={false}
          maxLength={isPassword ? 128 : 254}
        />
        {isPassword && (
          <Pressable accessibilityRole="button" accessibilityLabel={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`} onPress={() => setVisible((value) => !value)} style={styles.visibilityButton}>
            {visible ? <EyeOff color={colors.secondary} size={18} /> : <Eye color={colors.secondary} size={18} />}
          </Pressable>
        )}
      </View>
      {helper ? <Text style={styles.fieldHelper}>{helper}</Text> : null}
    </View>
  );
}

function ActionButton({ label, onPress, disabled = false, loading = false, variant = 'primary' }: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'primary' | 'secondary';
}) {
  const isPrimary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [styles.actionButton, isPrimary ? styles.primaryButton : styles.secondaryButton, (disabled || loading) && styles.disabledButton, pressed && !disabled && styles.pressedButton]}>
      {loading ? <ActivityIndicator color={isPrimary ? '#00141c' : colors.cyan} size="small" /> : <Text style={[styles.actionText, !isPrimary && styles.secondaryActionText]}>{label}</Text>}
    </Pressable>
  );
}

function InlineLink({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="link" onPress={onPress} hitSlop={8}><Text style={styles.link}>{label}</Text></Pressable>;
}

function AuthFooter({ prompt, action, onPress }: { prompt: string; action: string; onPress: () => void }) {
  return <View style={styles.footerRow}><Text style={styles.footerCopy}>{prompt} </Text><InlineLink label={action} onPress={onPress} /></View>;
}

function AvailabilityNotice({ availability, feature }: { availability: Availability; feature: 'signup' | 'email' }) {
  if (availability.emailDeliveryEnabled) {
    return availability.emailTestMode ? (
      <ConfigurationCard title="Resend test mode is active" message={`Only ${availability.testRecipient ?? 'the supported test recipient'} is accepted. Test messages do not reach arbitrary inboxes.`} />
    ) : null;
  }
  const featureLabel = feature === 'signup' ? 'Account registration and email verification' : 'Email verification and password recovery';
  return <ConfigurationCard title="Email setup needs attention" message={`${featureLabel} are paused until the Resend API key is verified and email delivery is enabled. Learner features and existing creator sign-in remain available.`} />;
}

function useAvailability() {
  return useQuery(api.auth.getCreatorAuthAvailability) as Availability | undefined;
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function isAllowedTestEmail(value: string, availability: Availability) {
  return !availability.emailTestMode || value.trim().toLowerCase() === availability.testRecipient?.toLowerCase();
}

function messageForAuthError() {
  return 'We could not complete that request. Check your details and try again.';
}

function passwordStrength(value: string) {
  if (!value) return '';
  if (value.length < 8) return 'Add more characters (minimum 8).';
  const variety = [/[a-z]/.test(value), /[A-Z]/.test(value), /\d/.test(value), /[^A-Za-z0-9]/.test(value)].filter(Boolean).length;
  return value.length >= 14 && variety >= 3 ? 'Strong password' : variety >= 2 ? 'Good password' : 'Try a longer, unique passphrase.';
}

export function CreateCreatorAccountScreen() {
  const { authClient } = useCreatorAuth();
  return <CreatorAuthShell title="Create Account">{authClient ? <CreateCreatorAccountForm /> : null}</CreatorAuthShell>;
}

function CreateCreatorAccountForm() {
  const { authClient } = useCreatorAuth();
  const availability = useAvailability();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!availability || !authClient) return <AuthLoading />;

  const createAccount = async () => {
    setError('');
    const normalizedEmail = email.trim().toLowerCase();
    if (name.trim().length < 2) return setError('Enter your full name.');
    if (!isValidEmail(normalizedEmail)) return setError('Enter a valid email address.');
    if (!isAllowedTestEmail(normalizedEmail, availability)) return setError(`Resend test mode only accepts ${availability.testRecipient}.`);
    if (password.length < 8 || password.length > 128) return setError('Use a password between 8 and 128 characters.');
    if (password !== confirmPassword) return setError('The passwords do not match.');
    if (!accepted) return setError('Accept the Terms and Privacy Policy to create a creator account.');
    if (!availability.emailDeliveryEnabled) return setError('Account creation is paused while the Resend email configuration is being verified.');

    setBusy(true);
    try {
      const result = await authClient.signUp.email({
        name: name.trim(),
        email: normalizedEmail,
        password,
        callbackURL: authCallback('/creator-sign-in?verified=1'),
      });
      if (result.error) {
        setError(messageForAuthError());
        return;
      }
      router.replace({ pathname: '/verify-creator-email', params: { email: normalizedEmail } });
    } catch {
      setError(messageForAuthError());
    } finally {
      setBusy(false);
    }
  };

  const openPolicy = async (path: 'terms' | 'privacy') => {
    try {
      await Linking.openURL(`https://techshelf1.vercel.app/${path}`);
    } catch {
      setError(`The ${path === 'terms' ? 'Terms' : 'Privacy Policy'} page could not be opened.`);
    }
  };

  return (
    <PageContent>
      <Eyebrow>CREATOR STUDIO</Eyebrow>
      <Intro title="Create your creator account" description="Use your verified email to access Creator Studio. Learner features stay available without an account." />
      {!availability.emailDeliveryEnabled && <AvailabilityNotice availability={availability} feature="signup" />}
      {availability.emailDeliveryEnabled && availability.emailTestMode && <AvailabilityNotice availability={availability} feature="signup" />}
      <FormGroup onSubmit={() => void createAccount()}>
        <TextField label="Full name" value={name} onChangeText={setName} placeholder="Your name" autoCapitalize="words" autoComplete="name" textContentType="name" returnKeyType="next" />
        <TextField label="Email address" value={email} onChangeText={setEmail} placeholder="name@example.com" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" returnKeyType="next" />
        <TextField label="Password" value={password} onChangeText={setPassword} placeholder="Create a password" secureTextEntry autoComplete="new-password" textContentType="newPassword" helper={passwordStrength(password) || 'Use 8–128 characters. A longer, unique passphrase is recommended.'} returnKeyType="next" />
        <TextField label="Confirm password" value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Enter your password again" secureTextEntry autoComplete="new-password" textContentType="newPassword" onSubmitEditing={() => void createAccount()} returnKeyType="done" />
      </FormGroup>
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: accepted }} onPress={() => setAccepted((value) => !value)} style={styles.termsRow}>
        <View style={[styles.checkbox, accepted && styles.checkboxSelected]}>{accepted && <CircleCheck color="#00141c" size={15} />}</View>
        <Text style={styles.termsText}>I agree to the </Text>
        <InlineLink label="Terms" onPress={() => void openPolicy('terms')} />
        <Text style={styles.termsText}> and </Text>
        <InlineLink label="Privacy Policy" onPress={() => void openPolicy('privacy')} />
      </Pressable>
      {error ? <StatusMessage message={error} /> : null}
      <ActionButton label="Create Account" loading={busy} disabled={!availability.emailDeliveryEnabled} onPress={() => void createAccount()} />
      <AuthFooter prompt="Already have an account?" action="Sign In" onPress={() => router.push('/creator-sign-in')} />
      <View style={styles.privacyHint}><ShieldCheck color={colors.muted} size={15} /><Text style={styles.privacyHintText}>Your learner library and watch history remain separate from your creator account.</Text></View>
    </PageContent>
  );
}

export function VerifyCreatorEmailScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const { authClient } = useCreatorAuth();
  return <CreatorAuthShell title="Verify Email">{authClient ? <VerifyCreatorEmailForm email={typeof params.email === 'string' ? params.email : ''} /> : null}</CreatorAuthShell>;
}

function VerifyCreatorEmailForm({ email }: { email: string }) {
  const { authClient } = useCreatorAuth();
  const availability = useAvailability();
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (remaining <= 0) return;
    const timer = setTimeout(() => setRemaining((value) => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);

  if (!availability || !authClient) return <AuthLoading />;
  const resend = async () => {
    setError(''); setMessage('');
    if (!isValidEmail(email)) return setError('Return to account creation and enter a valid email address.');
    if (!isAllowedTestEmail(email, availability)) return setError(`Resend test mode only accepts ${availability.testRecipient}.`);
    if (!availability.emailDeliveryEnabled) return setError('Verification email delivery is paused until the Resend configuration is verified.');
    setBusy(true);
    try {
      const result = await authClient.sendVerificationEmail({ email: email.trim().toLowerCase(), callbackURL: authCallback('/creator-sign-in?verified=1') });
      if (result.error) setError('We could not send a verification message. Try again later.');
      else setMessage('If delivery is available, a verification link has been sent. Check the inbox for the supported test recipient.');
    } catch {
      setError('We could not send a verification message. Try again later.');
    } finally {
      setRemaining(60);
      setBusy(false);
    }
  };

  return (
    <PageContent>
      <View style={styles.largeIcon}><ShieldCheck color={colors.cyan} size={32} strokeWidth={1.7} /></View>
      <Intro
        title={availability.emailDeliveryEnabled ? 'Check your email' : 'Email verification unavailable'}
        description={availability.emailDeliveryEnabled ? 'Open the verification link sent to the address below. Verification links expire after one hour.' : 'Creator access requires a verified email. Email delivery is paused until the Resend configuration is verified.'} />
      <View style={styles.emailPanel}><Text style={styles.fieldLabel}>Registered email</Text><Text accessibilityLabel="Registered email address" style={styles.emailValue}>{email || 'Email address not provided'}</Text></View>
      <View style={styles.verificationStatus}>
        <CircleAlert color={colors.cyan} size={15} />
        <Text style={styles.verificationStatusText}>Awaiting email verification</Text>
      </View>
      <AvailabilityNotice availability={availability} feature="email" />
      {message ? <StatusMessage tone="success" message={message} /> : null}
      {error ? <StatusMessage message={error} /> : null}
      <ActionButton label={remaining > 0 ? `Resend available in ${remaining}s` : 'Resend Verification Email'} loading={busy} disabled={!availability.emailDeliveryEnabled || remaining > 0} onPress={() => void resend()} />
      <ActionButton label="Return to Sign In" onPress={() => router.replace('/creator-sign-in')} variant="secondary" />
    </PageContent>
  );
}

export function CreatorSignInScreen() {
  const params = useLocalSearchParams<{ verified?: string }>();
  const { authClient } = useCreatorAuth();
  return <CreatorAuthShell title="Creator Sign In">{authClient ? <CreatorSignInForm verified={params.verified === '1'} /> : null}</CreatorAuthShell>;
}

function CreatorSignInForm({ verified }: { verified: boolean }) {
  const { authClient } = useCreatorAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!authClient) return <AuthLoading />;

  const signIn = async () => {
    setError('');
    if (!isValidEmail(email)) return setError('Enter a valid email address.');
    if (!password) return setError('Enter your password.');
    setBusy(true);
    try {
      const result = await authClient.signIn.email({ email: email.trim().toLowerCase(), password });
      if (result.error) {
        if (result.error.status === 403) {
          router.push({ pathname: '/verify-creator-email', params: { email: email.trim().toLowerCase() } });
          return;
        }
        setError('Sign in failed. Check your email and password, then try again.');
        return;
      }
      router.replace('/creator-dashboard');
    } catch {
      setError('Creator sign-in is temporarily unavailable. Your learner access is unaffected.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageContent>
      <Eyebrow>CREATOR STUDIO</Eyebrow>
      <Intro title="Welcome back" description="Sign in to manage your creator workspace." />
      {verified && <StatusMessage tone="success" message="Email verified. You can now sign in to Creator Studio." />}
      <FormGroup onSubmit={() => void signIn()}>
        <TextField label="Email address" value={email} onChangeText={setEmail} placeholder="name@example.com" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" returnKeyType="next" />
        <TextField label="Password" value={password} onChangeText={setPassword} placeholder="Your password" secureTextEntry autoComplete="current-password" textContentType="password" onSubmitEditing={() => void signIn()} returnKeyType="done" />
      </FormGroup>
      {error ? <StatusMessage message={error} /> : null}
      <View style={styles.forgotRow}><InlineLink label="Forgot Password?" onPress={() => router.push('/creator-forgot-password')} /></View>
      <ActionButton label="Sign In" loading={busy} onPress={() => void signIn()} />
      <AuthFooter prompt="New to Creator Studio?" action="Create Account" onPress={() => router.push('/create-creator-account')} />
      <View style={styles.privacyHint}><LockKeyhole color={colors.muted} size={15} /><Text style={styles.privacyHintText}>Verified creator access only. TechShelf learner features remain public.</Text></View>
    </PageContent>
  );
}

export function ForgotCreatorPasswordScreen() {
  const { authClient } = useCreatorAuth();
  return <CreatorAuthShell title="Password Recovery">{authClient ? <ForgotCreatorPasswordForm /> : null}</CreatorAuthShell>;
}

function ForgotCreatorPasswordForm() {
  const { authClient } = useCreatorAuth();
  const availability = useAvailability();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  if (!availability || !authClient) return <AuthLoading />;
  const requestReset = async () => {
    setError(''); setSent(false);
    if (!isValidEmail(email)) return setError('Enter a valid email address.');
    if (!isAllowedTestEmail(email, availability)) return setError(`Resend test mode only accepts ${availability.testRecipient}.`);
    if (!availability.emailDeliveryEnabled) return setError('Password recovery is paused until the Resend email configuration is verified.');
    setBusy(true);
    try {
      const result = await authClient.requestPasswordReset({ email: email.trim().toLowerCase(), redirectTo: authCallback('/creator-reset-password') });
      if (result.error) setError('We could not process that request. Try again later.');
      else setSent(true);
    } catch {
      setError('We could not process that request. Try again later.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <PageContent>
      <Intro title="Reset your password" description="Enter your creator account email. If an eligible account exists, we will send a secure reset link." />
      <AvailabilityNotice availability={availability} feature="email" />
      <FormGroup onSubmit={() => void requestReset()}><TextField label="Email address" value={email} onChangeText={setEmail} placeholder="name@example.com" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" /></FormGroup>
      {sent && <StatusMessage tone="success" message="If this address can receive TechShelf reset messages, a link will be sent. The message does not reveal whether an account exists." />}
      {error ? <StatusMessage message={error} /> : null}
      <ActionButton label="Send Reset Link" loading={busy} disabled={!availability.emailDeliveryEnabled} onPress={() => void requestReset()} />
      <ActionButton label="Return to Sign In" onPress={() => router.replace('/creator-sign-in')} variant="secondary" />
    </PageContent>
  );
}

export function ResetCreatorPasswordScreen() {
  const params = useLocalSearchParams<{ token?: string; error?: string }>();
  const { authClient } = useCreatorAuth();
  return <CreatorAuthShell title="Set New Password">{authClient ? <ResetCreatorPasswordForm token={typeof params.token === 'string' ? params.token : ''} invalid={Boolean(params.error)} /> : null}</CreatorAuthShell>;
}

function ResetCreatorPasswordForm({ token, invalid }: { token: string; invalid: boolean }) {
  const { authClient } = useCreatorAuth();
  const availability = useAvailability();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [complete, setComplete] = useState(false);
  if (!availability || !authClient) return <AuthLoading />;
  const submit = async () => {
    setError('');
    if (!token || invalid) return setError('This password reset link is invalid or expired. Request a new link.');
    if (password.length < 8 || password.length > 128) return setError('Use a password between 8 and 128 characters.');
    if (password !== confirmPassword) return setError('The passwords do not match.');
    setBusy(true);
    try {
      const result = await authClient.resetPassword({ newPassword: password, token });
      if (result.error) setError('This reset link is invalid or expired. Request a new link.');
      else setComplete(true);
    } catch {
      setError('This reset link is invalid or expired. Request a new link.');
    } finally {
      setBusy(false);
    }
  };
  if (complete) {
    return <PageContent><StatusMessage tone="success" message="Your password has been reset. Other active sessions have been revoked." /><ActionButton label="Continue to Sign In" onPress={() => router.replace('/creator-sign-in')} /></PageContent>;
  }
  return (
    <PageContent>
      <Intro title="Choose a new password" description="Create a new password for your creator account." />
      {(invalid || !token) && <ConfigurationCard title="Reset link unavailable" message="This link is missing, invalid or expired. Request another password reset email to continue." />}
      <FormGroup onSubmit={() => void submit()}>
        <TextField label="New password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" secureTextEntry autoComplete="new-password" textContentType="newPassword" helper={passwordStrength(password) || 'Use 8–128 characters and choose a unique passphrase.'} returnKeyType="next" />
        <TextField label="Confirm new password" value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Enter the new password again" secureTextEntry autoComplete="new-password" textContentType="newPassword" onSubmitEditing={() => void submit()} returnKeyType="done" />
      </FormGroup>
      {error ? <StatusMessage message={error} /> : null}
      <ActionButton label="Reset Password" loading={busy} disabled={!token || invalid} onPress={() => void submit()} />
      <ActionButton label="Request a New Link" onPress={() => router.replace('/creator-forgot-password')} variant="secondary" />
    </PageContent>
  );
}

export function CreatorDashboardScreen() {
  const { authClient } = useCreatorAuth();
  return <CreatorAuthShell title="Creator Studio">{authClient ? <CreatorDashboardContent /> : null}</CreatorAuthShell>;
}

function CreatorDashboardContent() {
  const { authClient } = useCreatorAuth();
  const session = authClient?.useSession();
  const user = session?.data?.user;
  const isAuthenticated = Boolean(user?.emailVerified);
  const profile = useQuery(api.creators.getMyCreatorProfile, isAuthenticated ? {} : 'skip');
  const ensureProfile = useMutation(api.creators.ensureMyCreatorProfile);
  const ensured = useRef(false);
  const [profileError, setProfileError] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (session?.isPending) return;
    if (!user) {
      router.replace('/creator-sign-in');
      return;
    }
    if (!user.emailVerified) {
      router.replace({ pathname: '/verify-creator-email', params: { email: user.email } });
    }
  }, [session?.isPending, user]);

  useEffect(() => {
    if (!isAuthenticated || profile !== null || ensured.current) return;
    ensured.current = true;
    void ensureProfile().catch(() => setProfileError('This creator profile could not be prepared. Contact support if the issue continues.'));
  }, [ensureProfile, isAuthenticated, profile]);

  const signOut = async () => {
    if (!authClient) return;
    setSigningOut(true);
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setProfileError('Sign out could not be completed. Try again.');
        return;
      }
      router.replace('/creator-studio');
    } catch {
      setProfileError('Sign out could not be completed. Try again.');
    } finally {
      setSigningOut(false);
    }
  };

  if (session?.isPending || (isAuthenticated && profile === undefined)) return <AuthLoading />;
  if (!user) return <PageContent><AuthLoading /></PageContent>;

  return (
    <PageContent>
      <View style={styles.dashboardHero}>
        <View style={styles.dashboardAvatar}><UserRound color={colors.cyan} size={31} strokeWidth={1.7} /></View>
        <Text style={styles.title}>Welcome, {user.name || 'Creator'}</Text>
        <Text style={styles.description}>{user.email}</Text>
        <View style={styles.verifiedPill}><CircleCheck color={colors.success} size={14} /><Text style={styles.verifiedText}>Verified creator</Text></View>
      </View>
      <View style={styles.dashboardCard}>
        <Text style={styles.configurationTitle}>Your creator workspace</Text>
        <Text style={styles.configurationText}>Your Creator Studio account is ready. Video uploads, content management and analytics will be added separately.</Text>
        {profile && <Text style={styles.metadata}>Account status: {profile.status === 'active' ? 'Active' : profile.status}</Text>}
      </View>
      {profileError ? <StatusMessage message={profileError} /> : null}
      <ActionButton label="Sign Out" loading={signingOut} onPress={() => void signOut()} variant="secondary" />
      <ActionButton label="Return to Learner Mode" onPress={() => router.replace('/profile')} variant="secondary" />
      <Text style={styles.privacyHintText}>Signing out does not remove your saved videos, playlists, watch history or other learner data.</Text>
    </PageContent>
  );
}

function AuthLoading() {
  return <View style={styles.loadingState}><ActivityIndicator color={colors.cyan} /><Text style={styles.loadingText}>Loading secure account service…</Text></View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, alignItems: 'center', backgroundColor: colors.background },
  screen: { flex: 1, minHeight: 0, maxWidth: 498, alignSelf: 'center' },
  keyboard: { flex: 1, minHeight: 0 },
  header: { height: 48, flexShrink: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: colors.text, fontSize: 17, lineHeight: 22, fontWeight: '700' },
  scroll: { flex: 1, minHeight: 0 },
  content: { paddingHorizontal: 12, paddingTop: 14, paddingBottom: 26, gap: 14 },
  eyebrow: { color: colors.cyan, fontSize: 10, lineHeight: 14, fontWeight: '700', letterSpacing: 1.5 },
  intro: { gap: 5, marginBottom: 2 },
  title: { color: colors.text, fontSize: 21, lineHeight: 28, fontWeight: '700' },
  description: { color: colors.secondary, fontSize: 13, lineHeight: 19 },
  form: { gap: 14, marginTop: 3 },
  fieldGroup: { gap: 6 },
  fieldLabel: { color: '#dce7f2', fontSize: 12, lineHeight: 16, fontWeight: '600' },
  inputRow: { minHeight: 46, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#24435d', borderRadius: 11, backgroundColor: colors.panel, paddingLeft: 12 },
  input: { flex: 1, minWidth: 0, minHeight: 44, paddingVertical: 9, paddingRight: 8, color: colors.text, fontSize: 14, lineHeight: 19 },
  visibilityButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  fieldHelper: { color: colors.muted, fontSize: 10, lineHeight: 14 },
  actionButton: { minHeight: 46, width: '100%', alignItems: 'center', justifyContent: 'center', borderRadius: 11, paddingHorizontal: 12 },
  primaryButton: { backgroundColor: colors.cyan },
  secondaryButton: { backgroundColor: '#071827', borderWidth: 1, borderColor: '#29465f' },
  actionText: { color: '#00141c', fontSize: 13, lineHeight: 18, fontWeight: '700' },
  secondaryActionText: { color: colors.text },
  disabledButton: { opacity: 0.48 },
  pressedButton: { opacity: 0.82 },
  link: { color: colors.cyan, fontSize: 12, lineHeight: 17, fontWeight: '600' },
  footerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', marginTop: 1 },
  footerCopy: { color: colors.secondary, fontSize: 12, lineHeight: 17 },
  forgotRow: { alignItems: 'flex-end', marginTop: -5 },
  statusMessage: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 10, borderRadius: 10 },
  errorBox: { backgroundColor: colors.errorBg, borderWidth: 1, borderColor: '#60313c' },
  successBox: { backgroundColor: colors.successBg, borderWidth: 1, borderColor: '#14554a' },
  errorText: { flex: 1, color: colors.error, fontSize: 11, lineHeight: 16 },
  successText: { flex: 1, color: colors.success, fontSize: 11, lineHeight: 16 },
  configurationCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, padding: 11, borderRadius: 10, borderWidth: 1, borderColor: colors.panelBorder, backgroundColor: '#041421' },
  flexCopy: { flex: 1, gap: 3 },
  configurationTitle: { color: colors.text, fontSize: 12, lineHeight: 16, fontWeight: '700' },
  configurationText: { color: colors.secondary, fontSize: 11, lineHeight: 16 },
  termsRow: { minHeight: 36, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },
  checkbox: { width: 18, height: 18, marginRight: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#688097', borderRadius: 4 },
  checkboxSelected: { backgroundColor: colors.cyan, borderColor: colors.cyan },
  termsText: { color: colors.secondary, fontSize: 11, lineHeight: 16 },
  privacyHint: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', gap: 7, paddingHorizontal: 3 },
  privacyHintText: { flex: 1, color: colors.muted, fontSize: 10, lineHeight: 15, textAlign: 'center' },
  loadingState: { flex: 1, minHeight: 170, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24 },
  loadingText: { color: colors.secondary, fontSize: 12, lineHeight: 17 },
  largeIcon: { width: 70, height: 70, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.cyan, borderRadius: 35, backgroundColor: '#041321' },
  emailPanel: { gap: 5, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.panelBorder, backgroundColor: colors.panel },
  emailValue: { color: colors.text, fontSize: 14, lineHeight: 19, fontWeight: '600' },
  verificationStatus: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 2 },
  verificationStatusText: { color: colors.secondary, fontSize: 11, lineHeight: 15, fontWeight: '600' },
  dashboardHero: { alignItems: 'center', gap: 7, paddingVertical: 15 },
  dashboardAvatar: { width: 82, height: 82, marginBottom: 5, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.cyan, borderRadius: 41, backgroundColor: '#041321' },
  verifiedPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, marginTop: 3, borderRadius: 20, backgroundColor: '#082b2c' },
  verifiedText: { color: colors.success, fontSize: 10, lineHeight: 14, fontWeight: '600' },
  dashboardCard: { gap: 7, padding: 14, borderWidth: 1, borderColor: colors.panelBorder, borderRadius: 12, backgroundColor: colors.panel },
  metadata: { color: colors.cyan, fontSize: 11, lineHeight: 15, fontWeight: '600' },
});
