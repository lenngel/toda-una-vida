const COVER = 'portada';
const [key] = address();
const scrolls = new Map();
const opened = new Set();
const march = new Audio();
const letter = document.querySelector('.letter');
const WELCOME = letter.querySelector('.outcome').textContent;
const source = Object.assign(document.createElement('div'), { className: 'source', tabIndex: -1, hidden: true });
let book, notes, palio, shown, followed = false;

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
		if (!target.closest('.source') || target.closest('a')) toggleSource(target.closest('.cite'));
		if (target.closest('.write')) openLetter();
		if (target.closest('.letter .close')) letter.close();
	});
	addEventListener('keydown', event => {
		const { key: pressed, target } = event;
		if (['Enter', ' '].includes(pressed) && target.matches('.cite')) {
			event.preventDefault();
			toggleSource(target);
		}
		if (pressed !== 'Escape' || source.hidden) return;
		const { number } = source.dataset;
		toggleSource();
		document.querySelectorAll('.cite')[number - 1].focus();
	});
	letter.addEventListener('submit', send);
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
	else if (section && document.getElementById(section)) {
		const target = document.getElementById(section);
		const clipping = target.closest('.clipping');
		if (clipping) clipping.open = true;
		target.scrollIntoView();
	} else scrollTo(0, 0);
}

function render(page) {
	const { title, html } = book.pages[page];
	document.body.dataset.page = page;
	source.hidden = true;
	notes = [];
	document.title = page === COVER ? 'Toda una vida' : `${title} | Toda una vida`;
	const button = `<button class="march">${palio}<span></span></button>`;
	document.body.innerHTML = page === COVER ? `<main class="cover">${html.replace('<!--march-->', button)}</main>` : `<header><a class="name" href="#/${COVER}">Toda una vida</a>${button}</header>
<div class="wiki">
<details class="menu"><summary>Páginas</summary><nav aria-label="Páginas"></nav></details>
<main class="article">${html}</main>
</div>`;
	if (book.mailbox) {
		document.body.insertAdjacentHTML('beforeend', '<button class="write">¿Dudas o correcciones? Escríbenos</button>');
		document.body.append(letter);
	}
	showMarch();
	for (const image of document.querySelectorAll('img[data-photo]')) image.src = book.photos[image.dataset.photo];
	if (page !== COVER) typeset(page);
	const nav = document.querySelector('nav');
	if (nav) {
		nav.innerHTML = Object.entries(book.pages).filter(([name]) => name !== COVER).map(([name, { label }]) => `<a href="#/${name}"${name === page ? ' aria-current="page"' : ''}>${label}</a>`).join('');
		const wide = matchMedia('(min-width: 60rem)');
		const menu = document.querySelector('.menu');
		menu.open = wide.matches;
		wide.onchange = () => menu.open = wide.matches;
	}
	for (const link of [document, ...notes].flatMap(part => [...part.querySelectorAll('a[href^="#/"]')])) link.setAttribute('href', `#${key}${link.getAttribute('href').slice(1)}`);
}

// Only the look changes here: every word, link and photo of the page stays.
function typeset(page) {
	const article = document.querySelector('.article');
	if (page !== 'bibliografia') for (const block of article.querySelectorAll('p, li, figcaption, td')) {
		if (!block.closest('blockquote') && !block.querySelector('p')) moveSources(block);
	}
	const lead = article.querySelector('h1 + p');
	lead?.classList.toggle('lead', lead.textContent.length < 280);
	const facts = document.getElementById('datos-básicos')?.nextElementSibling;
	if (facts) facts.replaceWith(columns(facts));
	for (const chapter of group(article, 'H2', 'chapter')) {
		const first = chapter.querySelector('h2 + p');
		if (!['mensajes', 'prensa'].includes(page)) first?.classList.toggle('initial', first.textContent.length > 200 && /^\p{L}/u.test(first.textContent));
		if (page === 'prensa') group(chapter, 'H3', 'clipping').forEach(fold);
	}
}

// The sources in brackets become a small number that shows them, whole, when tapped.
function moveSources(block) {
	const found = [];
	for (const { 0: text, index } of block.textContent.matchAll(/\s*\([^()]*\)/g)) {
		const end = index + text.length;
		if (!isSource(text, stretch(block, index, end).cloneContents(), block)) continue;
		if (found.at(-1)?.[1] === index) found.at(-1)[1] = end;
		else found.push([index, end]);
	}
	const before = notes.length;
	for (const [order, [start, end]] of [...found.entries()].reverse()) {
		const range = stretch(block, start, end);
		notes[before + order] = range.extractContents();
		const number = before + order + 1;
		// Not a <button>: browsers may break the line around one, even next to a word joiner.
		const button = Object.assign(document.createElement('span'), { className: 'cite', textContent: number, role: 'button', tabIndex: 0, ariaLabel: `Fuente ${number}` });
		range.insertNode(button);
		button.before('\u2060');
		button.after('\u2060');
	}
}

function isSource(text, content, block) {
	if (text.includes('comunicación personal')) return true;
	if (block.tagName === 'FIGCAPTION') return /, (\d{4}|s\.f\.)/.test(text);
	const link = content.querySelector('a');
	return !!link && (/^(copia|extracto|texto)$/.test(link.textContent) || (link.getAttribute('href').startsWith('#/bibliografia') && /\d{4}|s\.f\./.test(text)));
}

function stretch(block, start, end) {
	const range = document.createRange();
	const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
	for (let node, passed = 0; node = walker.nextNode(); passed += node.length) {
		if (start >= passed && start < passed + node.length) range.setStart(node, start - passed);
		if (end > passed && end <= passed + node.length) range.setEnd(node, end - passed);
	}
	return range;
}

function toggleSource(button) {
	const same = !source.hidden && source.dataset.number === button?.textContent;
	source.hidden = true;
	if (!button || same) return;
	source.dataset.number = button.textContent;
	source.replaceChildren(notes[button.textContent - 1].cloneNode(true));
	source.hidden = false;
	document.body.append(source);
	const { left, bottom } = button.getBoundingClientRect();
	source.style.left = `${Math.max(16, Math.min(left - source.offsetWidth / 2, document.documentElement.clientWidth - source.offsetWidth - 16))}px`;
	source.style.top = `${bottom + scrollY + 8}px`;
	source.focus({ preventScroll: true });
}

function columns(list) {
	const table = document.createElement('dl');
	table.className = 'facts';
	for (const item of list.children) {
		const [, term, value] = item.innerHTML.match(/^(.*?): (.*)$/s);
		table.insertAdjacentHTML('beforeend', `<dt>${term}</dt><dd>${value}</dd>`);
	}
	return table;
}

function group(parent, tag, className) {
	const groups = [];
	for (const node of [...parent.children]) {
		if (node.tagName === tag) {
			groups.push(Object.assign(document.createElement('section'), { className }));
			node.before(groups.at(-1));
		}
		groups.at(-1)?.append(node);
	}
	return groups;
}

function fold(clipping) {
	const [heading, ...rest] = clipping.children;
	const details = Object.assign(document.createElement('details'), { className: 'clipping', open: opened.has(heading.id) });
	details.innerHTML = '<summary><div class="headline"><p class="paper"></p></div></summary>';
	details.querySelector('.headline').prepend(heading);
	details.querySelector('.paper').textContent = rest[0].textContent.split('. ')[0];
	const photo = clipping.querySelector('img');
	if (photo) details.firstChild.append(Object.assign(document.createElement('img'), { src: photo.src, alt: '', className: 'thumb' }));
	details.append(...rest);
	details.addEventListener('toggle', () => details.open ? opened.add(heading.id) : opened.delete(heading.id));
	clipping.replaceWith(details);
}

function openLetter() {
	const { page } = document.body.dataset;
	const section = [...document.querySelectorAll('.article :is(h2, h3)')].findLast(heading => heading.checkVisibility() && heading.getBoundingClientRect().top < innerHeight / 2);
	letter.querySelector('.place').textContent = page === COVER ? 'Sobre la portada' : `Sobre «${book.pages[page].label}»${section ? `, en «${section.textContent}»` : ''}`;
	letter.querySelector('.outcome').textContent = WELCOME;
	letter.showModal();
}

async function send(event) {
	event.preventDefault();
	const { name, text } = event.target.elements;
	const button = letter.querySelector('[type=submit]');
	const outcome = letter.querySelector('.outcome');
	button.disabled = true;
	outcome.textContent = 'Enviando…';
	try {
		const body = await sealLetter({ name: name.value, text: text.value, place: letter.querySelector('.place').textContent });
		const answer = await fetch(`https://api.github.com/repos/${book.mailbox.repository}/issues`, {
			method: 'POST',
			headers: { Authorization: `Bearer ${book.mailbox.token}`, 'Content-Type': 'application/json' },
			body: JSON.stringify({ title: 'Letter', body }),
		});
		if (!answer.ok) throw new Error(answer.status);
		text.value = '';
		outcome.textContent = '¡Enviado! Gracias por ayudarnos.';
	} catch {
		outcome.textContent = 'No se ha podido enviar. Tu mensaje sigue aquí: comprueba la conexión y vuelve a intentarlo.';
	}
	button.disabled = false;
}

// Only the Pi has the private half of the mailbox key, so whoever has the link cannot read other people's letters.
async function sealLetter(content) {
	const curve = { name: 'ECDH', namedCurve: 'P-256' };
	const mailbox = await crypto.subtle.importKey('raw', Uint8Array.from(atob(book.mailbox.key), character => character.charCodeAt()), curve, false, []);
	const own = await crypto.subtle.generateKey(curve, false, ['deriveKey']);
	const secret = await crypto.subtle.deriveKey({ name: 'ECDH', public: mailbox }, own.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
	const iv = crypto.getRandomValues(new Uint8Array(12));
	const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, secret, new TextEncoder().encode(JSON.stringify(content)));
	const bytes = [await crypto.subtle.exportKey('raw', own.publicKey), iv, sealed].flatMap(part => [...new Uint8Array(part)]);
	return btoa(bytes.map(byte => String.fromCharCode(byte)).join(''));
}

function showMarch() {
	const button = document.querySelector('.march');
	button.classList.toggle('playing', !march.paused);
	button.querySelector('span').textContent = march.paused ? 'Tocar la marcha' : 'Parar la marcha';
}
