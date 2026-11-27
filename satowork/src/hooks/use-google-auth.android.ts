import { useRef } from 'react';
import Constants from 'expo-constants';
import { useSignInWithGoogle } from '@clerk/expo/google';
import { useHostedAuth } from '@clerk/expo/hosted-auth';

import type { GoogleAuthCallbacks } from './use-google-auth.types';
import { getGoogleAuthErrorMessage } from './use-google-auth.types';

export function useGoogleAuth({
  onAuthenticated,
  onError,
  onLoadingChange,
}: GoogleAuthCallbacks) {
  const { startHostedAuth } = useHostedAuth();
  const { startGoogleAuthenticationFlow } = useSignInWithGoogle();
  const inProgress = useRef(false);
  const isExpoGo = Constants.appOwnership === 'expo';

  return async () => {
    if (inProgress.current) return;
    inProgress.current = true;
    onLoadingChange(true);
    onError('');
    try {
      if (isExpoGo) {
        const { createdSessionId, authSessionResult } = await startHostedAuth({ mode: 'sign-in' });

        if (authSessionResult?.type === 'cancel' || authSessionResult?.type === 'dismiss') return;
        if (!createdSessionId) {
          onError('No Clerk session was created. Check that Google is enabled in the Clerk Account Portal.');
          return;
        }
      } else {
        const { createdSessionId, setActive, signUp } = await startGoogleAuthenticationFlow();

        if (!createdSessionId || !setActive) {
          if (signUp?.status === 'missing_requirements') {
            onError(
              'Your Clerk sign-up requires additional fields. Configure those requirements or add a sign-up completion screen.',
            );
          }
          return;
        }

        await setActive({ session: createdSessionId });
      }

      await onAuthenticated();
    } catch (error) {
      const errorCode =
        typeof error === 'object' && error !== null && 'code' in error
          ? String(error.code)
          : undefined;
      if (errorCode === 'SIGN_IN_CANCELLED' || errorCode === '-5') return;
      onError(getGoogleAuthErrorMessage(error));
    } finally {
      inProgress.current = false;
      onLoadingChange(false);
    }
  };
}
