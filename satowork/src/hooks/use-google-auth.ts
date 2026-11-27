import { useRef } from 'react';
import { useSSO } from '@clerk/expo';
import * as Linking from 'expo-linking';

import type { GoogleAuthCallbacks } from './use-google-auth.types';
import { getGoogleAuthErrorMessage } from './use-google-auth.types';

export function useGoogleAuth({
  onAuthenticated,
  onError,
  onLoadingChange,
}: GoogleAuthCallbacks) {
  const { startSSOFlow } = useSSO();
  const inProgress = useRef(false);

  return async () => {
    if (inProgress.current) return;
    inProgress.current = true;
    onLoadingChange(true);
    onError('');
    try {
      const { createdSessionId, setActive, authSessionResult, signUp } = await startSSOFlow({
        strategy: 'oauth_google',
        redirectUrl: Linking.createURL('sso-callback'),
      });

      if (authSessionResult?.type === 'cancel' || authSessionResult?.type === 'dismiss') return;
      if (!createdSessionId || !setActive) {
        onError(
          signUp?.status === 'missing_requirements'
            ? 'Your Clerk sign-up requires additional fields. Configure those requirements or add a sign-up completion screen.'
            : 'Clerk did not create a session. Check that Google is enabled in Clerk and the callback URL is allowlisted.',
        );
        return;
      }

      await setActive({ session: createdSessionId });
      await onAuthenticated();
    } catch (error) {
      onError(getGoogleAuthErrorMessage(error));
    } finally {
      inProgress.current = false;
      onLoadingChange(false);
    }
  };
}
