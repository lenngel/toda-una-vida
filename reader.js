const COVER = 'portada';
const [key] = address();
const scrolls = new Map();
let book, shown, followed = false;

start();

async function start() {
	try {
		book = await open(key);
	} catch {
		document.body.innerHTML = '<main class="closed"><h1>Toda una vida</h1><p>Esta página solo se abre con el enlace completo. Vuelve a tocarlo en el mensaje donde te lo mandaron y, si no funciona, pide que te lo manden otra vez.</p></main>';
		return;
	}
	history.scrollRestoration = 'manual';
	addEventListener('click', ({ target }) => {
		if (target.closest('a[href^="#"]')) followed = true;
	});
	addEventListener('scroll', () => scrolls.set(shown, scrollY), { passive: true });
	addEventListener('hashchange', show);
	show();
}

function address() {
	return location.hash.slice(1).split('/').map(decodeURIComponent);
}

async function open(key) {
	const sealed = new Uint8Array(await (await fetch('book.bin', { cache: 'no-cache' })).arrayBuffer());
	const bytes = Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/')), character => character.charCodeAt());
	const secret = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['decrypt']);
	return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: sealed.slice(0, 12) }, secret, sealed.slice(12))));
}

function show() {
	const [linkKey, name = COVER, section] = address();
	if (linkKey !== key) return location.reload();
	const page = book.pages[name] ? name : COVER;
	if (document.body.dataset.page !== page) render(page);
	shown = location.hash;
	const place = !followed && scrolls.get(shown);
	followed = false;
	if (place !== undefined && place !== false) scrollTo(0, place);
	else if (section && document.getElementById(section)) document.getElementById(section).scrollIntoView();
	else scrollTo(0, 0);
}

function render(page) {
	const { title, html } = book.pages[page];
	document.body.dataset.page = page;
	document.title = page === COVER ? 'Toda una vida' : `${title} | Toda una vida`;
	document.body.innerHTML = page === COVER ? `<main class="cover">${html}</main>` : `<header><a class="name" href="#/${COVER}">Toda una vida</a></header>
<div class="wiki">
<details class="menu"><summary>Páginas</summary><nav aria-label="Páginas"></nav></details>
<main class="article">${html}</main>
</div>`;
	const nav = document.querySelector('nav');
	if (nav) {
		nav.innerHTML = Object.entries(book.pages).filter(([name]) => name !== COVER).map(([name, { label }]) => `<a href="#/${name}"${name === page ? ' aria-current="page"' : ''}>${label}</a>`).join('');
		const wide = matchMedia('(min-width: 60rem)');
		const menu = document.querySelector('.menu');
		menu.open = wide.matches;
		wide.onchange = () => menu.open = wide.matches;
	}
	for (const link of document.querySelectorAll('a[href^="#/"]')) link.setAttribute('href', `#${key}${link.getAttribute('href').slice(1)}`);
}
