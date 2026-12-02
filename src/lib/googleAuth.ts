import firebaseConfig from '../../firebase-applet-config.json';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  type User,
} from 'firebase/auth';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

export const SCOPES = [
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

for (const scope of SCOPES) {
  provider.addScope(scope);
}

let cachedAccessToken: string | null = null;

console.error('[GoogleAuth] Firebase inicializado.');
console.error('[GoogleAuth] oAuthClientId (apiKey) leído:', firebaseConfig.apiKey);
console.error('[GoogleAuth] projectId leído:', firebaseConfig.projectId);
console.error('[GoogleAuth] authDomain leído:', firebaseConfig.authDomain);

export const googleIdentitySignIn = async (): Promise<{
  idToken: string;
  email: string;
  displayName: string;
}> => {
  try {
    const result = await signInWithPopup(auth, provider);
    const user: User = result.user;
    const idToken = await user.getIdToken();
    if (!idToken) {
      const err = new Error('No se obtuvo el token de identidad de Google.');
      console.error('[GoogleAuth] googleIdentitySignIn: no idToken', { user });
      throw err;
    }
    let email = user.email ?? '';
    let displayName = user.displayName ?? '';
    console.error('[GoogleAuth] googleIdentitySignIn OK:', {
      email,
      displayName,
      idTokenPrefix: idToken.substring(0, 20) + '...',
    });
    return { idToken, email, displayName };
  } catch (error) {
    console.error('[GoogleAuth] googleIdentitySignIn error real:', error);
    throw error;
  }
};

export const googleSignIn = async (): Promise<{
  accessToken: string;
  user: { email: string; displayName: string };
} | null> => {
  try {
    const result = await signInWithPopup(auth, provider);
    const user: User = result.user;
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const accessToken = credential?.accessToken ?? null;
    if (!accessToken) {
      const err = new Error(
        'No se pudo obtener el token de acceso de Google Workspace.',
      );
      console.error('[GoogleAuth] googleSignIn: no accessToken', {
        user: { email: user.email, displayName: user.displayName },
      });
      throw err;
    }
    cachedAccessToken = accessToken;
    console.error('[GoogleAuth] googleSignIn OK:', {
      email: user.email,
      displayName: user.displayName,
      accessTokenPrefix: accessToken.substring(0, 20) + '...',
    });
    return {
      accessToken,
      user: {
        email: user.email ?? '',
        displayName: user.displayName ?? '',
      },
    };
  } catch (error) {
    console.error('[GoogleAuth] googleSignIn error real:', error);
    throw error;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export function explainGoogleAuthError(error: unknown): string {
  const firebaseError = error as {
    code?: string;
    message?: string;
    email?: string;
    credential?: any;
  };
  const msg = firebaseError?.message ?? String(error);
  const lower = msg.toLowerCase();
  console.error('[GoogleAuth] explainGoogleAuthError:', {
    code: firebaseError?.code,
    message: msg,
    email: firebaseError?.email,
    credential: firebaseError?.credential,
  });
  if (
    firebaseError?.code === 'auth/popup-blocked' ||
    lower.includes('popup') ||
    lower.includes('ventana')
  ) {
    return 'El navegador bloqueó la ventana emergente de Google. Permite ventanas emergentes para este sitio e inténtalo nuevamente.';
  }
  if (
    firebaseError?.code === 'auth/popup-closed-by-user' ||
    lower.includes('user cancelled') ||
    lower.includes('canceló')
  ) {
    return 'Se canceló el inicio de sesión con Google.';
  }
  if (
    firebaseError?.code === 'auth/unauthorized-domain' ||
    lower.includes('unauthorized-domain') ||
    lower.includes('not allowed') ||
    lower.includes('origin')
  ) {
    return 'Google bloqueó el inicio de sesión desde este dominio. Agrega http://localhost:3000 a los orígenes autorizados (Authorized JavaScript origins) en Google Cloud Console → Credenciales → tu OAuth 2.0 Client ID, y recarga la app.';
  }
  if (
    firebaseError?.code === 'auth/network-request-failed' ||
    lower.includes('network')
  ) {
    return 'Error de red al conectar con Google. Verifica tu conexión a internet e inténtalo nuevamente.';
  }
  return msg || 'No se pudo completar el inicio de sesión con Google.';
}

export const logoutGoogle = async (): Promise<void> => {
  try {
    await auth.signOut();
    cachedAccessToken = null;
    console.error('[GoogleAuth] logoutGoogle OK');
  } catch (error) {
    console.error('[GoogleAuth] logoutGoogle error:', error);
    throw error;
  }
};

export const getCurrentGoogleUser = (): User | null => {
  return auth.currentUser;
};

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void,
) => {
  return auth.onAuthStateChanged((user: User | null) => {
    if (user) {
      user
        .getIdToken()
        .then((token) => {
          onAuthSuccess?.(user, token);
        })
        .catch(() => {
          onAuthFailure?.();
        });
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};
