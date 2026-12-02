import firebaseConfig from '../../firebase-applet-config.json';

const CLIENT_ID = firebaseConfig.oAuthClientId
  ?? '1092265636021-8btr2oeh6kr71k34rg2h9jv5epufam50.apps.googleusercontent.com';

console.error('[GoogleAuth] oAuthClientId leído de firebase-applet-config.json:', CLIENT_ID);
console.error('[GoogleAuth] projectId leído:', firebaseConfig.projectId);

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

let gisiInitPromise: Promise<void> | null = null;
let cachedAccessToken: string | null = null;

function waitForRequestIdToken(timeoutMs = 12000): Promise<void> {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      const gis = (window as any).google?.accounts?.id;
      if (gis?.requestIdToken) {
        resolve();
        return;
      }
      if (Date.now() - start > timeoutMs) {
        const err = new Error(
          'Google Identity Services: requestIdToken no disponible tras '
          + timeoutMs + ' ms. Verifica que localhost esté en Authorized JavaScript origins de Google Cloud Console.'
        );
        console.error('[GoogleAuth] Timeout requestIdToken:', err.message, { clientId: CLIENT_ID });
        reject(err);
        return;
      }
      setTimeout(poll, 100);
    };
    poll();
  });
}

async function loadGisi(): Promise<void> {
  // Si ya está listo, salir enseguida.
  if (
    typeof window !== 'undefined' &&
    (window as any).google?.accounts?.id?.requestIdToken
  ) {
    return;
  }

  // Si hay una promesa pendiente, devolverla.
  if (gisiInitPromise) return gisiInitPromise;

  gisiInitPromise = new Promise((resolve, reject) => {
    // Elimina script previo si existe para forzar recarga limpia.
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    if (existing) {
      existing.remove();
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;

    let timer: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      if (timer) clearTimeout(timer);
      script.onload = null;
      script.onerror = null;
    };

    script.onload = () => {
      waitForRequestIdToken(10000)
        .then(() => {
          cleanup();
          resolve();
        })
        .catch((err) => {
          cleanup();
          // Reinicia la promesa para permitir reintentos.
          gisiInitPromise = null;
          console.error('[GoogleAuth] loadGisi falló, reiniciando promesa:', err.message, { clientId: CLIENT_ID });
          reject(err);
        });
    };

    script.onerror = () => {
      cleanup();
      gisiInitPromise = null;
      const err = new Error(
        'No se pudo cargar el script de Google Identity Services '
        + '(https://accounts.google.com/gsi/client).'
      );
      console.error('[GoogleAuth] No se pudo cargar script GIS:', err.message, { clientId: CLIENT_ID });
      reject(err);
    };

    timer = setTimeout(() => {
      cleanup();
      gisiInitPromise = null;
      const err = new Error(
        'Tiempo de espera agotado cargando Google Identity Services.'
      );
      console.error('[GoogleAuth] Timeout cargando GIS:', err.message, { clientId: CLIENT_ID });
      reject(err);
    }, 15000);

    document.head.appendChild(script);
  });

  return gisiInitPromise;
}

export const googleIdentitySignIn = async (): Promise<{
  idToken: string;
  email: string;
  displayName: string;
}> => {
  await loadGisi();
  return new Promise((resolve, reject) => {
    const gis = (window as any).google?.accounts?.id;
    if (!gis?.requestIdToken) {
      const err = new Error(
        'Google Identity Services no está listo (requestIdToken no disponible).'
      );
      console.error('[GoogleAuth] requestIdToken no disponible. window.google:', typeof window !== 'undefined' ? (window as any).google : undefined, { clientId: CLIENT_ID });
      reject(err);
      return;
    }
    gis.requestIdToken({
      client_id: CLIENT_ID,
      callback: (response: any) => {
        if (response.error) {
          const err = new Error(
            response.error || 'Error de Google Identity Services al iniciar sesión.'
          );
          console.error('[GoogleAuth] requestIdToken error:', response.error, { clientId: CLIENT_ID });
          reject(err);
          return;
        }
        const idToken = response.credential;
        if (!idToken) {
          const err = new Error('No se obtuvo el token de identidad de Google.');
          console.error('[GoogleAuth] No se obtuvo idToken:', response, { clientId: CLIENT_ID });
          reject(err);
          return;
        }
        let email = '';
        let displayName = '';
        try {
          const payload = JSON.parse(atob(idToken.split('.')[1]));
          email = payload.email ?? '';
          displayName = payload.name ?? payload.given_name ?? '';
        } catch {
          // Ignora errores de parseo del JWT.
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
  return new Promise((resolve, reject) => {
    const gis = (window as any).google?.accounts?.id;
    if (!gis?.requestAccessToken) {
      const err = new Error(
        'Google Identity Services no está listo (requestAccessToken no disponible).'
      );
      console.error('[GoogleAuth] requestAccessToken no disponible. window.google:', typeof window !== 'undefined' ? (window as any).google : undefined, { clientId: CLIENT_ID });
      reject(err);
      return;
    }
    gis.requestAccessToken({
      client_id: CLIENT_ID,
      scope: SCOPES.join(' '),
      callback: (response: any) => {
        if (response.error) {
          const err = new Error(
            response.error || 'Error al solicitar acceso a Google Workspace.'
          );
          console.error('[GoogleAuth] requestAccessToken error:', response.error, { clientId: CLIENT_ID });
          reject(err);
          return;
        }
        const accessToken = response.access_token;
        if (!accessToken) {
          const err = new Error('No se obtuvo el token de acceso de Google Workspace.');
          console.error('[GoogleAuth] No se obtuvo accessToken:', response, { clientId: CLIENT_ID });
          reject(err);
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
  console.error('[GoogleAuth] Error completo:', error, { msg });
  const lower = msg.toLowerCase();
  if (
    lower.includes('idpiframe_initialization_failed') ||
    lower.includes('not allowed') ||
    lower.includes('unauthorized') ||
    lower.includes('origin') ||
    lower.includes('authorized')
  ) {
    return 'Google bloqueó el inicio de sesión desde este dominio. Agrega http://localhost:3000 a los orígenes autorizados (Authorized JavaScript origins) en Google Cloud Console → Credenciales → tu OAuth 2.0 Client ID, y recarga la app.';
  }
  if (lower.includes('popup') || lower.includes('ventana')) {
    return 'El navegador bloqueó la ventana emergente de Google. Permite ventanas emergentes para este sitio e inténtalo nuevamente.';
  }
  if (lower.includes('user cancelled') || lower.includes('canceló')) {
    return 'Se canceló el inicio de sesión con Google.';
  }
  if (lower.includes('requestidtoken') || lower.includes('no disponible')) {
    return msg;
  }
  return msg || 'No se pudo completar el inicio de sesión con Google.';
}
