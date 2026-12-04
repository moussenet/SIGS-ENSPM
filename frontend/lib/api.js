const API = process.env.NEXT_PUBLIC_API_URL;
 if (!API) {
  console.error('NEXT_PUBLIC_API_URL est manquant dans .env.local');
 }
export function viderSession() {
  localStorage.removeItem('access');
  localStorage.removeItem('refresh');
}

async function rafraichir() {
  const refresh = localStorage.getItem('refresh');
  if (!refresh) return false;

  const r = await fetch(`${API}/auth/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh }),
  });
  if (!r.ok) return false;

  const data = await r.json();
  localStorage.setItem('access', data.access);
  if (data.refresh) localStorage.setItem('refresh', data.refresh);
  return true;
}

export async function apiFetch(chemin, options = {}) {
  const estFichier =
    typeof FormData !== 'undefined' && options.body instanceof FormData;

  const envoyer = () =>
    fetch(`${API}${chemin}`, {
      ...options,
      headers: {
        ...(estFichier ? {} : { 'Content-Type': 'application/json' }),
        ...(options.headers || {}),
        Authorization: `Bearer ${localStorage.getItem('access')}`,
      },
    });

  let res = await envoyer();
  if (res.status === 401 && (await rafraichir())) {
    res = await envoyer();
  }
  return res;
}

export function messageErreur(data) {
  if (!data) return 'Erreur inconnue';
  if (typeof data.detail === 'string') return data.detail;
  const messages = Object.values(data)
    .flat()
    .filter((m) => typeof m === 'string');
  return messages.length ? messages.join(' ') : 'Erreur inconnue';
}