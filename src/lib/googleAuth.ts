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
        reject(new Error(
          'Google Identity Services: requestIdToken no disponible tras '
          + timeoutMs + ' ms. Verifica que localhost esté en Authorized JavaScript origins de Google Cloud Console.'
        ));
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
          reject(err);
        });
    };

    script.onerror = () => {
      cleanup();
      gisiInitPromise = null;
      reject(new Error(
        'No se pudo cargar el script de Google Identity Services '
        + '(https://accounts.google.com/gsi/client).'
      ));
    };

    timer = setTimeout(() => {
      cleanup();
      gisiInitPromise = null;
      reject(new Error(
        'Tiempo de espera agotado cargando Google Identity Services.'
      ));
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
      reject(new Error(
        'Google Identity Services no está listo (requestIdToken no disponible).'
      ));
      return;
    }
    gis.requestIdToken({
      client_id: CLIENT_ID,
      callback: (response: any) => {
        if (response.error) {
          reject(new Error(
            response.error || 'Error de Google Identity Services al iniciar sesión.'
          ));
          return;
        }
        const idToken = response.credential;
        if (!idToken) {
          reject(new Error('No se obtuvo el token de identidad de Google.'));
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
      reject(new Error(
        'Google Identity Services no está listo (requestAccessToken no disponible).'
      ));
      return;
    }
    gis.requestAccessToken({
      client_id: CLIENT_ID,
      scope: SCOPES.join(' '),
      callback: (response: any) => {
        if (response.error) {
          reject(new Error(
            response.error || 'Error al solicitar acceso a Google Workspace.'
          ));
          return;
        }
        const accessToken = response.access_token;
        if (!accessToken) {
          reject(new Error('No se obtuvo el token de acceso de Google Workspace.'));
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
