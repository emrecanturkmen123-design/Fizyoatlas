// The Sites build retains its managed ChatGPT sign-in. External hosting uses Access.
export const externalHosting = (import.meta as ImportMeta & {env?:Record<string,string>}).env?.VITE_AUTH_PROVIDER === 'cloudflare';
// Giriş sistemi kurulana kadar (/auth/login 503) giriş bağlantıları ve giriş davetleri gizli. Geri açmak için true yap.
export const SHOW_LOGIN: boolean = false;
export const signInLabel = externalHosting ? 'Hesapla kayıt' : 'ChatGPT ile giriş yap';
export function signInUrl(returnTo:string){return (externalHosting?'/auth/login':'/signin-with-chatgpt')+'?return_to='+encodeURIComponent(returnTo);}
