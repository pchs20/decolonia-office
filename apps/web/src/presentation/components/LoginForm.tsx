'use client';

import { useTranslation } from 'react-i18next';

interface LoginFormProps {
  accessDenied: boolean;
  action: () => Promise<void>;
  /** Present only when local dev login is enabled (development with AUTH_DEV_LOGIN=true). */
  devLoginAction?: () => Promise<void>;
}

export function LoginForm({ accessDenied, action, devLoginAction }: LoginFormProps) {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-sm border px-8 py-10 w-full max-w-sm flex flex-col items-center gap-6">
        <h1 className="text-xl font-semibold text-gray-900">Decolonia Office</h1>

        {accessDenied && (
          <div className="w-full rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 text-center">
            {t('login.accessDenied')}
          </div>
        )}

        <form action={action}>
          <button
            type="submit"
            className="flex items-center gap-3 px-5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
          >
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
              <path fill="none" d="M0 0h48v48H0z"/>
            </svg>
            {accessDenied ? t('login.tryDifferentAccount') : t('login.signIn')}
          </button>
        </form>

        {devLoginAction ? (
          <form action={devLoginAction} className="w-full" data-testid="dev-login-form">
            <button
              type="submit"
              className="w-full rounded-lg border border-dashed border-amber-400 bg-amber-50 px-5 py-2.5 text-sm font-medium text-amber-800 hover:bg-amber-100 transition-colors"
            >
              {t('login.devLogin')}
            </button>
          </form>
        ) : null}
      </div>
    </div>
  );
}
