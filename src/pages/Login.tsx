import { useState, type FormEvent } from 'react';
import { ArrowRight, Building2, Eye, EyeOff, Lock, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { Button } from '../components/ui/Button.tsx';
import { Card, CardBody } from '../components/ui/Card.tsx';
import { Input } from '../components/ui/Input.tsx';
import { GoogleSignInButton } from '../components/GoogleSignInButton.tsx';
import { explainGoogleAuthError, googleIdentitySignIn } from '../lib/googleAuth.ts';

const demoCredentials = [
  { role: 'Administrador', email: 'admin@inamoc.edu.co', password: 'admin123', color: 'bg-[#3425F5]' },
  { role: 'Instructor', email: 'alejandro.restrepo@misena.edu.co', password: 'inst123', color: 'bg-[#3425F5]' },
  { role: 'Estudiante SENA', email: 'laura.gomez@soy.sena.edu.co', password: 'est123', color: 'bg-[#3425F5]' },
];

type LoginMode = 'login' | 'register';

export function Login() {
  const [mode, setMode] = useState<LoginMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [fullName, setFullName] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [phone, setPhone] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const { login, loginWithGoogle, registerNaturalPerson } = useAuth();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      if (mode === 'login') {
        await login({ email, password });
      } else {
        await registerNaturalPerson({ fullName, documentId, email, phone, password, passwordConfirmation, acceptedTerms });
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'No fue posible completar la solicitud.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setError('');
    setIsGoogleLoading(true);
    try {
      const google = await googleIdentitySignIn();
      if (!google) {
        throw new Error('Google no devolvió un token de identidad.');
      }
      await loginWithGoogle(google.idToken);
    } catch (requestError) {
      console.error('[Login] Google sign-in error real:', requestError);
      const errorMsg = explainGoogleAuthError(requestError);
      if (errorMsg) {
        setError(errorMsg);
      }
    } finally {
      setIsGoogleLoading(false);
    }
  }

  function changeMode(nextMode: LoginMode) {
    setMode(nextMode);
    setError('');
    setPassword('');
    setPasswordConfirmation('');
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F4F6FF] px-4 py-8">
      <div className="w-full max-w-lg">
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E1E6F5] bg-white shadow-[0_4px_20px_-4px_rgba(16,27,58,.06)]">
            <Building2 className="h-7 w-7 text-[#0A7A63]" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#142044]">INAMOC Nómina</h1>
          <p className="mt-1 text-base text-[#142044]">Acceso SENA y espacio independiente para personas naturales</p>
        </div>

        <Card className="shadow-[0_8px_32px_-8px_rgba(16,27,58,.08)]">
          <CardBody className="pb-7">
            <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-[#EEF0FF] p-1" role="tablist" aria-label="Tipo de acceso">
              <button type="button" role="tab" aria-selected={mode === 'login'} onClick={() => changeMode('login')} className={`min-h-11 rounded-lg px-3 text-sm font-semibold ${mode === 'login' ? 'bg-white text-[#142044] shadow-[0_4px_20px_-4px_rgba(16,27,58,.06)]' : 'text-[#142044] hover:text-[#142044]'}`}>Iniciar sesión</button>
              <button type="button" role="tab" aria-selected={mode === 'register'} onClick={() => changeMode('register')} className={`min-h-11 rounded-lg px-3 text-sm font-semibold ${mode === 'register' ? 'bg-white text-[#142044] shadow-[0_4px_20px_-4px_rgba(16,27,58,.06)]' : 'text-[#142044] hover:text-[#142044]'}`}>Crear cuenta personal</button>
            </div>

            <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#E1E6F5] bg-[#EEF0FF]/70 p-3.5">
              {mode === 'register' ? <UserRound className="mt-0.5 h-5 w-5 shrink-0 text-[#3425F5]" /> : <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#3425F5]" />}
              <div>
                <p className="text-sm font-semibold text-[#142044]">{mode === 'register' ? 'Acceso para cualquier persona natural' : 'Usa correo institucional o personal'}</p>
                <p className="mt-0.5 text-sm leading-5 text-[#142044]">{mode === 'register' ? 'Tu cuenta tendrá un espacio de nómina privado e independiente. No necesitas correo SENA.' : 'Las personas naturales pueden iniciar con su correo personal; las cuentas SENA conservan sus espacios y permisos.'}</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5"><label htmlFor="natural-full-name" className="text-sm font-semibold text-[#142044]">Nombre completo</label><Input id="natural-full-name" type="text" autoComplete="name" placeholder="Nombre y apellidos" value={fullName} onChange={(event) => setFullName(event.target.value)} required minLength={3} /></div>
                    <div className="space-y-1.5"><label htmlFor="natural-document" className="text-sm font-semibold text-[#142044]">Documento de identidad</label><Input id="natural-document" type="text" autoComplete="off" placeholder="Cédula o documento" value={documentId} onChange={(event) => setDocumentId(event.target.value)} required minLength={5} /></div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5"><label htmlFor="natural-email" className="text-sm font-semibold text-[#142044]">Correo electrónico</label><Input id="natural-email" leftIcon={<Mail className="h-4 w-4" />} type="email" autoComplete="email" placeholder="tu.correo@gmail.com" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
                    <div className="space-y-1.5"><label htmlFor="natural-phone" className="text-sm font-semibold text-[#142044]">Teléfono <span className="font-normal text-[#68799E]">(opcional)</span></label><Input id="natural-phone" type="tel" autoComplete="tel" placeholder="300 000 0000" value={phone} onChange={(event) => setPhone(event.target.value)} /></div>
                  </div>
                </>
              )}

              {mode === 'login' && <div className="space-y-1.5"><label htmlFor="login-email" className="text-sm font-semibold text-[#142044]">Correo electrónico</label><Input id="login-email" leftIcon={<Mail className="h-4 w-4" />} type="email" autoComplete="email" placeholder="nombre@correo.com" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>}

              <div className="relative space-y-1.5">
                <label htmlFor="login-password" className="text-sm font-semibold text-[#142044]">{mode === 'register' ? 'Crea una contraseña' : 'Contraseña'}</label>
                <Input id="login-password" leftIcon={<Lock className="h-4 w-4" />} type={showPassword ? 'text' : 'password'} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} placeholder={mode === 'register' ? 'Mínimo 8 caracteres' : 'Tu contraseña'} value={password} onChange={(event) => setPassword(event.target.value)} className="pr-12" minLength={mode === 'register' ? 8 : undefined} required />
                <button type="button" onClick={() => setShowPassword((visible) => !visible)} className="absolute right-3 top-8 rounded p-1 text-[#68799E] hover:text-[#142044]" aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
              </div>

              {mode === 'register' && (
                <>
                  <div className="space-y-1.5"><label htmlFor="password-confirmation" className="text-sm font-semibold text-[#142044]">Confirma la contraseña</label><Input id="password-confirmation" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Escríbela nuevamente" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} required minLength={8} /></div>
                  <label className="flex items-start gap-2.5 text-sm leading-5 text-[#142044]"><input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} required className="mt-1 h-4 w-4 accent-teal-800" /><span>Acepto el tratamiento de mis datos personales para crear y administrar mi espacio de trabajo.</span></label>
                </>
              )}

              {error && <div className="rounded-lg border border-[#F9C2DA] bg-[#FDE7F1] px-3.5 py-3 text-sm leading-5 text-[#D93B87]" role="alert">{error}</div>}
              <Button type="submit" variant="primary" size="lg" fullWidth isLoading={isLoading}>{mode === 'register' ? 'Crear mi espacio personal' : 'Iniciar sesión'} <ArrowRight className="h-4 w-4" /></Button>
            </form>

            <div className="relative my-6"><div className="absolute inset-0 flex items-center"><span className="w-full border-t border-[#E1E6F5]" /></div><span className="relative flex justify-center bg-white px-2 text-xs font-medium uppercase text-[#68799E]">o continúa con Google</span></div>
            <div className="flex justify-center"><GoogleSignInButton onClick={handleGoogleSignIn} disabled={isGoogleLoading} label={isGoogleLoading ? 'Verificando cuenta…' : 'Continuar con Google'} /></div>
            <p className="mt-3 text-center text-xs leading-5 text-[#68799E]">Google crea o recupera tu espacio personal. Las cuentas SENA reconocidas conservan su rol institucional.</p>

            {import.meta.env.DEV && (
              <div className="mt-6 border-t border-[#E1E6F5] pt-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#68799E]">Cuentas de demostración</p>
                <div className="grid gap-1.5 sm:grid-cols-3">
                  {demoCredentials.map((credential) => <button type="button" key={credential.email} onClick={() => { setMode('login'); setEmail(credential.email); setPassword(credential.password); setError(''); }} className="rounded-lg border border-[#E1E6F5] bg-[#F4F6FF] px-2.5 py-2 text-left hover:bg-[#EEF0FF]"><span className={`mb-1 inline-block h-2 w-2 rounded-full ${credential.color}`} /><span className="block text-xs font-semibold text-[#142044]">{credential.role}</span><span className="block truncate text-[10px] text-[#68799E]">{credential.email}</span></button>)}
                </div>
              </div>
            )}
          </CardBody>
        </Card>
        <p className="mt-5 text-center text-xs text-[#68799E]">© {new Date().getFullYear()} INAMOC · Nómina SENA</p>
      </div>
    </div>
  );
}
