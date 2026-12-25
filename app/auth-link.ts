import type {LoginProvider} from './session-probe';
// The Sites build retains its managed ChatGPT sign-in. External hosting uses Google, or Cloudflare Access.
export const externalHosting = (import.meta as ImportMeta & {env?:Record<string,string>}).env?.VITE_AUTH_PROVIDER === 'cloudflare';
/** Giriş bağlantıları yalnız sunucu hazır bir giriş bildirirse görünür: useLogin (session-probe.ts). */
export const signInLabel = (login?:LoginProvider) => login==='google' ? 'Google ile giriş yap' : externalHosting ? 'Hesapla kayıt' : 'ChatGPT ile giriş yap';
export function signInUrl(returnTo:string){return (externalHosting?'/auth/login':'/signin-with-chatgpt')+'?return_to='+encodeURIComponent(returnTo);}
