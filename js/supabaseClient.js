// Cliente Supabase único, importado pelas páginas.
import { createClient } from "@supabase/supabase-js";

const rawUrl = import.meta.env.SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL || import.meta.env.NEXT_PUBLIC_SUPABASE_URL;
const key = import.meta.env.SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!rawUrl || !key) {
  throw new Error(
    "Variáveis do Supabase ausentes. Configure SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY."
  );
}

// A integração pode fornecer a URL da Data API (/rest/v1). O SDK adiciona
// /rest/v1 e /auth/v1 por conta própria; ele precisa da origem do projeto.
const url = new URL(rawUrl).origin;

const CHAVE_MANTER_LOGIN = "studyholics.manter_login";

export function definirManterLogin(manter) {
  try {
    if (manter) localStorage.setItem(CHAVE_MANTER_LOGIN, "1");
    else localStorage.removeItem(CHAVE_MANTER_LOGIN);
  } catch { /* ignora */ }
}

export function deveManterLogin() {
  try {
    return localStorage.getItem(CHAVE_MANTER_LOGIN) === "1";
  } catch {
    return false;
  }
}

const authStorage = {
  getItem(k) {
    const alvo = deveManterLogin() ? window.localStorage : window.sessionStorage;
    return alvo.getItem(k);
  },
  setItem(k, v) {
    const manter = deveManterLogin();
    const alvo = manter ? window.localStorage : window.sessionStorage;
    const outro = manter ? window.sessionStorage : window.localStorage;
    outro.removeItem(k);
    alvo.setItem(k, v);
  },
  removeItem(k) {
    window.localStorage.removeItem(k);
    window.sessionStorage.removeItem(k);
  },
};

// A chave "publishable" é feita para ficar no front-end; quem protege os dados
// são as regras de RLS criadas no SQL. NUNCA coloque a chave "secret" aqui.
export const supabase = createClient(url, key, {
  auth: {
    storage: authStorage,
    persistSession: true,
    autoRefreshToken: true,
  },
});