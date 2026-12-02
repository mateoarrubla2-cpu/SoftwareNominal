import firebaseConfig from '../../firebase-applet-config.json';

const CLIENT_ID = firebaseConfig.oAuthClientId
  ?? '1092265636021-8btr2oeh6kr71k34rg2h9jv5epufam50.apps.googleusercontent.com';

export const SCOPES = [
  'openid',
  'email',
  'profile',
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.metadata',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/spreadsheets.readonly',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/documents',
  'https://www.googleapis.com/auth/documents.readonly',
] as const;

let gisiReadyPromise: Promise<void> | null = null;
let cachedAccessToken: string | null = null;

function loadGisi(): Promise<void> {
  if (gisiReadyPromise) return gisiReadyPromise;
  gisiReadyPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    if (existing) {
      waitForGisiId().then(resolve).catch(reject);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      waitForGisiId().then(resolve).catch(reject);
    };
    script.onerror = () =>
      reject(new Error('No se pudo cargar Google Identity Services'));
    document.head.appendChild(script);
  });
  return gisiReadyPromise;
}

async function waitForGisiId(): Promise<void> {
  const maxWait = 10000;
  const start = Date.now();
  while (!(window as any).google?.accounts?.id) {
    if (Date.now() - start > maxWait) {
      throw new Error(
        'Google Identity Services no se inicializó a tiempo.',
      );
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

function ensureGisi() {
  if (
    typeof window === 'undefined' ||
    !(window as any).google?.accounts?.id
  ) {
    throw new Error('Google Identity Services no está disponible.');
  }
}

export const googleIdentitySignIn = async (): Promise<{
  idToken: string;
  email: string;
  displayName: string;
}> => {
  await loadGisi();
  ensureGisi();
  return new Promise((resolve, reject) => {
    (window as any).google.accounts.id.requestIdToken({
      client_id: CLIENT_ID,
      callback: (response: any) => {
        if (response.error) {
          reject(
            new Error(
              response.error ||
                'Error de Google Identity Services al iniciar sesión.',
            ),
          );
          return;
        }
        const idToken = response.credential;
        if (!idToken) {
          reject(
            new Error(
              'No se obtuvo el token de identidad de Google.',
            ),
          );
          return;
        }
        let email = '';
        let displayName = '';
        try {
          const payload = JSON.parse(atob(idToken.split('.')[1]));
          email = payload.email ?? '';
          displayName = payload.name ?? payload.given_name ?? '';
        } catch {
          // Ignora errores de parseo del JWT (solo se usa para mostrar datos).
        }
        resolve({ idToken, email, displayName });
      },
      prompt: 'select_account',
    });
  });
};

export const googleSignIn = async (): Promise<{
  accessToken: string;
} | null> => {
  await loadGisi();
  ensureGisi();
  return new Promise((resolve, reject) => {
    (window as any).google.accounts.id.requestAccessToken({
      client_id: CLIENT_ID,
      scope: SCOPES.join(' '),
      callback: (response: any) => {
        if (response.error) {
          reject(
            new Error(
              response.error ||
                'Error al solicitar acceso a Google Workspace.',
            ),
          );
          return;
        }
        const accessToken = response.access_token;
        if (!accessToken) {
          reject(
            new Error(
              'No se obtuvo el token de acceso de Google Workspace.',
            ),
          );
          return;
        }
        cachedAccessToken = accessToken;
        resolve({ accessToken });
      },
    });
  });
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export function explainGoogleAuthError(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error);
  const lower = msg.toLowerCase();
  if (
    lower.includes('idpiframe_initialization_failed') ||
    lower.includes('not allowed') ||
    lower.includes('unauthorized')
  ) {
    return 'Google bloqueó el inicio de sesión desde este dominio. Agrega localhost a los orígenes autorizados (Authorized JavaScript origins) en Google Cloud Console y recarga la app.';
  }
  if (lower.includes('popup') || lower.includes('ventana')) {
    return 'El navegador bloqueó la ventana emergente de Google. Permite ventanas emergentes para este sitio e inténtalo nuevamente.';
  }
  if (lower.includes('user cancelled') || lower.includes('canceló')) {
    return 'Se canceló el inicio de sesión con Google.';
  }
  return msg || 'No se pudo completar el inicio de sesión con Google.';
}
