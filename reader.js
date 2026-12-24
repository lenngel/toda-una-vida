const COVER = 'portada';
const [key] = address();
const scrolls = new Map();
const march = new Audio();
let book, palio, shown, followed = false;

start();

async function start() {
	try {
		[book, palio] = await Promise.all([unseal('book.bin').then(bytes => JSON.parse(new TextDecoder().decode(bytes))), fetch('palio.svg').then(answer => answer.text())]);
	} catch {
		document.body.innerHTML = '<main class="closed"><h1>Toda una vida</h1><p>Esta página solo se abre con el enlace completo. Vuelve a tocarlo en el mensaje donde te lo mandaron y, si no funciona, pide que te lo manden otra vez.</p></main>';
		return;
	}
	history.scrollRestoration = 'manual';
	for (const change of ['play', 'pause', 'ended']) march.addEventListener(change, showMarch);
	addEventListener('click', ({ target }) => {
		if (target.closest('.march')) march.paused ? march.play() : march.pause();
		if (target.closest('a[href^="#"]')) followed = true;
	});
	addEventListener('scroll', () => scrolls.set(shown, scrollY), { passive: true });
	addEventListener('hashchange', show);
	show();
	// Loaded ahead of the tap: Safari only plays sound right after one.
	march.src = URL.createObjectURL(new Blob([await unseal('march.bin')], { type: 'audio/mpeg' }));
}

function address() {
	return location.hash.slice(1).split('/').map(decodeURIComponent);
}

async function unseal(file) {
	const sealed = new Uint8Array(await (await fetch(file, { cache: 'no-cache' })).arrayBuffer());
	const bytes = Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/')), character => character.charCodeAt());
	const secret = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['decrypt']);
	return crypto.subtle.decrypt({ name: 'AES-GCM', iv: sealed.slice(0, 12) }, secret, sealed.slice(12));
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
	const button = `<button class="march">${palio}<span></span></button>`;
	document.body.innerHTML = page === COVER ? `<main class="cover">${html.replace('<!--march-->', button)}</main>` : `<header><a class="name" href="#/${COVER}">Toda una vida</a>${button}</header>
<div class="wiki">
<details class="menu"><summary>Páginas</summary><nav aria-label="Páginas"></nav></details>
<main class="article">${html}</main>
</div>`;
	showMarch();
	for (const image of document.querySelectorAll('img[data-photo]')) image.src = book.photos[image.dataset.photo];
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

function showMarch() {
	const button = document.querySelector('.march');
	button.classList.toggle('playing', !march.paused);
	button.querySelector('span').textContent = march.paused ? 'Tocar la marcha' : 'Parar la marcha';
}
