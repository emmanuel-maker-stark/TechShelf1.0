export type GoogleAuthCallbacks = {
  onAuthenticated: () => void | Promise<void>;
  onError: (message: string) => void;
  onLoadingChange: (loading: boolean) => void;
};

export function getGoogleAuthErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Google sign-in failed. Please try again.';
}
