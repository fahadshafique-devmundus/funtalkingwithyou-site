// Deletes an account the same way the app does: a password login, then the
// delete_account() database function. The publishable key is meant to be public.
const SERVER = 'https://xfmmwqiggoaxinsoqxcr.supabase.co';
const KEY = 'sb_publishable_aBK5fgPY23DDbEfmvpmEXA_ridAbOkI';

const texts = {
  // The English page text is in index.html.
  en: {
    needAll: 'Enter your email and password, and tick the box.',
    wrong: 'The email or password isn’t right.',
    unconfirmed: 'This email was never confirmed. Write to us and we’ll delete the account.',
    tooMany: 'Too many tries. Wait a little and try again.',
    offline: 'We couldn’t connect. Check your internet and try again.',
    unknown: 'Something went wrong, so your account may not be deleted. Try again, or write to us.',
  },
  es: {
    title: 'Elimina tu cuenta',
    done: 'Tu cuenta se ha eliminado.',
    intro: 'Esta página elimina para siempre tu cuenta de Fun Talking With You. No se puede deshacer. Podrás seguir jugando sin una cuenta.',
    email: 'Correo electrónico',
    password: 'Contraseña',
    sure: 'Entiendo que mi cuenta no se puede recuperar.',
    submit: 'Eliminar mi cuenta',
    whatTitle: 'Qué se elimina',
    what: 'De inmediato: tu correo, contraseña, nombre, lugar guardado en las cartas, idioma y tamaño del texto.',
    keptTitle: 'Qué puede quedar',
    kept: 'Las copias de los correos con códigos que te enviamos pueden quedar en nuestro buzón. Escríbenos y las eliminaremos. Los registros técnicos de nuestro proveedor de alojamiento se borran automáticamente poco después. Tu última carta queda en tu dispositivo hasta que desinstales la aplicación o borres sus datos.',
    otherTitle: 'Otras formas',
    inApp: 'En la aplicación: toca el icono de la cuenta, luego «Eliminar cuenta», y escribe tu contraseña. Si entras con Google, elige allí tu cuenta de Google.',
    byEmail: '¿Olvidaste tu contraseña? Crea una nueva en la aplicación con «¿Olvidaste tu contraseña?». Si no puedes, escríbenos desde el correo de tu cuenta:',
    needAll: 'Escribe tu correo y tu contraseña, y marca la casilla.',
    wrong: 'El correo o la contraseña no son correctos.',
    unconfirmed: 'Este correo nunca se confirmó. Escríbenos y eliminaremos la cuenta.',
    tooMany: 'Demasiados intentos. Espera un poco e inténtalo de nuevo.',
    offline: 'No pudimos conectarnos. Revisa tu conexión a internet e inténtalo de nuevo.',
    unknown: 'Algo salió mal y es posible que tu cuenta no se haya eliminado. Inténtalo de nuevo o escríbenos.',
  },
  fr: {
    title: 'Supprime ton compte',
    done: 'Ton compte a été supprimé.',
    intro: 'Cette page supprime définitivement ton compte Fun Talking With You. C’est irréversible. Tu pourras toujours jouer sans compte.',
    email: 'E-mail',
    password: 'Mot de passe',
    sure: 'Je comprends que mon compte ne pourra pas être récupéré.',
    submit: 'Supprimer mon compte',
    whatTitle: 'Ce qui est supprimé',
    what: 'Immédiatement : ton e-mail, ton mot de passe, ton prénom, ta place dans le jeu, la langue et la taille du texte.',
    keptTitle: 'Ce qui peut rester',
    kept: 'Des copies des e-mails contenant tes codes peuvent rester dans notre messagerie. Écris-nous et nous les supprimerons. Les journaux techniques de notre hébergeur sont effacés automatiquement peu après. Ta dernière carte reste sur ton appareil jusqu’à ce que tu désinstalles l’application ou effaces ses données.',
    otherTitle: 'Autres moyens',
    inApp: 'Dans l’application : touche l’icône du compte, puis « Supprimer le compte », et saisis ton mot de passe. Si tu te connectes avec Google, choisis-y ton compte Google.',
    byEmail: 'Mot de passe oublié ? Choisis-en un nouveau dans l’application avec « Mot de passe oublié ? ». Si tu n’y arrives pas, écris-nous depuis l’adresse e-mail de ton compte :',
    needAll: 'Saisis ton e-mail et ton mot de passe, et coche la case.',
    wrong: 'L’e-mail ou le mot de passe est incorrect.',
    unconfirmed: 'Cet e-mail n’a jamais été confirmé. Écris-nous et nous supprimerons le compte.',
    tooMany: 'Trop d’essais. Attends un peu avant de réessayer.',
    offline: 'Connexion impossible. Vérifie ton accès à internet et réessaie.',
    unknown: 'Un problème est survenu et ton compte n’est peut-être pas supprimé. Réessaie ou écris-nous.',
  },
};

const $ = (selector) => document.querySelector(selector);
const slots = [...document.querySelectorAll('[data-t]')];
for (const slot of slots) texts.en[slot.dataset.t] = slot.textContent;

let language = 'en';
let problem = null;

function showProblem(name) {
  problem = name;
  $('#problem').hidden = !name;
  $('#problem').textContent = name ? texts[language][name] : '';
}

function useLanguage(next) {
  language = next;
  document.documentElement.lang = next;
  document.title = `${texts[next].title} – Fun Talking With You`;
  for (const slot of slots) slot.textContent = texts[next][slot.dataset.t];
  for (const button of document.querySelectorAll('[data-lang]')) {
    button.setAttribute('aria-pressed', String(button.dataset.lang === next));
  }
  showProblem(problem);
}

async function post(path, body, token) {
  const headers = { apikey: KEY, 'content-type': 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;
  let response;
  try {
    response = await fetch(SERVER + path, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw 'offline';
  }
  const data = await response.json().catch(() => null);
  if (response.ok) return data;
  if (response.status === 429) throw 'tooMany';
  const code = data?.error_code ?? data?.code;
  if (code === 'invalid_credentials') throw 'wrong';
  if (code === 'email_not_confirmed') throw 'unconfirmed';
  throw 'unknown';
}

async function deleteAccount(email, password) {
  const login = await post('/auth/v1/token?grant_type=password', { email, password });
  if (!login?.access_token) throw 'unknown';
  try {
    await post('/rest/v1/rpc/delete_account', {}, login.access_token);
  } catch {
    // Do not leave this login open. Whether the account is gone is uncertain.
    await post('/auth/v1/logout?scope=local', {}, login.access_token).catch(() => {});
    throw 'unknown';
  }
}

$('form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  if (!form.checkValidity()) {
    showProblem('needAll');
    form.querySelector(':invalid').focus();
    return;
  }
  showProblem(null);
  $('#submit').disabled = true;
  try {
    await deleteAccount($('#email').value.trim(), $('#password').value);
    form.reset();
    $('#ask').hidden = true;
    $('#done').hidden = false;
    $('#done p').focus();
  } catch (error) {
    showProblem(typeof error === 'string' ? error : 'unknown');
  } finally {
    $('#submit').disabled = false;
  }
});

for (const button of document.querySelectorAll('[data-lang]')) {
  button.addEventListener('click', () => useLanguage(button.dataset.lang));
}
const wanted = (navigator.languages ?? []).map((l) => l.slice(0, 2)).find((l) => texts[l]);
useLanguage(wanted ?? 'en');
