import { h, borne } from "/outils.js";
import { api, chercher } from "/donnees.js";

export const COTE = 64;
export const MAX_BOULES = 18;
const MOTIFS = ["terrain", "uni", "taches", "rayures", "damier"];
const SIGNES = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const nombres = (v) => v.replace(/#.*/, "").trim().split(/\s+/).map(Number);
const teinte = (v) => (/#[0-9a-f]{6}/i.exec(v) || ["#808080"])[0].toLowerCase();

export function analyser(texte) {
	const f = { nom: "", motif: "terrain", peaux: [], boules: [], anneau: null, balance: false, image: "", teintes: [], lignes: [], kit: null };
	for (const ligne of texte.split("\n")) {
		const k = ligne.indexOf(":"), cle = ligne.slice(0, k), v = ligne.slice(k + 1).trim();
		if (cle === "nom") f.nom = v;
		else if (cle === "motif") f.motif = MOTIFS.includes(v) ? v : "terrain";
		else if (cle === "peau") f.peaux.push(teinte(v));
		else if (cle === "geste") f.balance = v === "balance";
		else if (cle === "boule") { const [x, y, z, a, b, c, penche] = nombres(v); f.boules.push({ x, y, z, a, b, c, penche, teinte: teinte(v) }); }
		else if (cle === "anneau") { const [de, a] = nombres(v); f.anneau = { de, a, teinte: teinte(v) }; }
		else if (cle === "image") f.image = v === "autour" ? "autour" : "place";
		else if (cle === "teintes") f.teintes = v.match(/.{6}/g) || [];
		else if (cle === "ligne") f.lignes.push(v);
		else if (cle === "kit") try { f.kit = JSON.parse(v); } catch { f.kit = null; }
	}
	return f;
}

const court = (n) => String(Math.round(n * 1000) / 1000);
export function ecrire(f) {
	return [`nom: ${f.nom}`, `motif: ${f.motif}`, ...f.peaux.map((p) => `peau: ${p}`), `geste: ${f.balance ? "balance" : "tourne"}`,
		...f.boules.map((b) => `boule: ${[b.x, b.y, b.z, b.a, b.b, b.c, b.penche].map(court).join(" ")} ${b.teinte}`),
		...(f.anneau ? [`anneau: ${court(f.anneau.de)} ${court(f.anneau.a)} ${f.anneau.teinte}`] : []),
		...(f.kit ? [`kit: ${JSON.stringify(f.kit)}`] : [])].join("\n") + "\n";
}

const ouvrirImage = (adresse) => new Promise((bien, mal) => { const i = new Image(); i.onload = () => bien(i); i.onerror = mal; i.src = adresse; });
const enAdresse = (blob) => new Promise((bien, mal) => { const l = new FileReader(); l.onload = () => bien(l.result); l.onerror = mal; l.readAsDataURL(blob); });

const images = new Map();
export const oublier = (id) => images.delete(id);
export function image(id) {
	if (!images.has(id)) images.set(id, chercher("image?id=" + encodeURIComponent(id)).then((r) => { if (!r.ok) throw new Error(id); return r.blob(); }).then(enAdresse).then(ouvrirImage).catch(() => { images.delete(id); return null; }));
	return images.get(id);
}

function peindre(f) {
	const c = h("canvas", { width: COTE, height: COTE }), p = c.getContext("2d"), d = p.createImageData(COTE, COTE);
	f.lignes.forEach((l, y) => [...l].forEach((s, x) => {
		const q = f.teintes[SIGNES.indexOf(s)], k = (y * COTE + x) * 4;
		if (q && s !== ".") d.data.set([0, 2, 4].map((i) => parseInt(q.slice(i, i + 2), 16)).concat(255), k);
	}));
	p.putImageData(d, 0, 0);
	return c;
}

export async function charger(id) {
	const r = await chercher("forme?id=" + encodeURIComponent(id));
	const f = r.ok ? analyser(await r.text()) : null;
	if (!f || f.image) {
		const i = await image(id);
		if (i) return { ...(f || analyser("image: place")), dessin: i };
		if (f) return { ...f, dessin: peindre(f) };
	}
	return f;
}

export const versMonde = (f, geste) => ({
	habit: f.image === "autour" ? 5 : f.image ? 1 : MOTIFS.indexOf(f.motif),
	peaux: [f.peaux[0] || "#b9b4c4", f.peaux[1] || f.peaux[0] || "#b9b4c4"],
	boules: f.boules.slice(0, MAX_BOULES),
	anneau: f.anneau,
	balance: geste ? geste === "balance" : f.balance || !!f.image,
	enPlace: f.image === "place",
	portrait: f.dessin || null
});

export function reduire(i, max, carre) {
	const l = i.naturalWidth || i.width, k = i.naturalHeight || i.height, e = Math.min(1, max / Math.max(l, k));
	const c = h("canvas", { width: carre ? max : Math.max(1, Math.round(l * e)), height: carre ? max : Math.max(1, Math.round(k * e)) }), p = c.getContext("2d");
	const g = carre ? max / Math.max(l, k) : e;
	p.imageSmoothingQuality = "high";
	p.drawImage(i, (c.width - l * g) / 2, (c.height - k * g) / 2, l * g, k * g);
	return c;
}

function pixeliser(i, nom, mode) {
	const c = reduire(i, COTE, true), d = c.getContext("2d").getImageData(0, 0, COTE, COTE).data, comptes = new Map();
	const cle = (k) => (d[k] >> 4) << 8 | (d[k + 1] >> 4) << 4 | d[k + 2] >> 4;
	for (let k = 0; k < d.length; k += 4) if (d[k + 3] > 127) {
		const q = comptes.get(cle(k)) || [0, 0, 0, 0];
		[0, 1, 2].forEach((n) => { q[n] += d[k + n]; });
		q[3]++;
		comptes.set(cle(k), q);
	}
	const gardees = [];
	for (const q of [...comptes.values()].sort((a, b) => b[3] - a[3])) {
		const t = [0, 1, 2].map((n) => Math.round(q[n] / q[3]));
		if (gardees.length < SIGNES.length && gardees.every((g) => Math.abs(g[0] - t[0]) + Math.abs(g[1] - t[1]) + Math.abs(g[2] - t[2]) > 26)) gardees.push(t);
	}
	const lignes = Array.from({ length: COTE }, (_, y) => Array.from({ length: COTE }, (_, x) => {
		const k = (y * COTE + x) * 4;
		if (d[k + 3] <= 127) return ".";
		let mieux = 0, ecart = 1e9;
		gardees.forEach((g, n) => { const e = (g[0] - d[k]) ** 2 + (g[1] - d[k + 1]) ** 2 + (g[2] - d[k + 2]) ** 2; if (e < ecart) { ecart = e; mieux = n; } });
		return SIGNES[mieux];
	}).join(""));
	return `nom: ${nom}\nimage: ${mode}\nteintes: ${gardees.map((g) => g.map((v) => v.toString(16).padStart(2, "0")).join("")).join("")}\n${lignes.map((l) => "ligne: " + l).join("\n")}\n`;
}

const MORCEAU = 6000;
export const nommer = (texte) => texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\.[a-z0-9]+$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32) || "image";

export async function garderImage(id, nom, i, max = 768) {
	const texte = reduire(i, max).toDataURL("image/png").split(",")[1].replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
	for (let k = 0; k < texte.length; k += MORCEAU) {
		const r = await api("image", { id, texte: texte.slice(k, k + MORCEAU), debut: k ? 0 : 1, fin: k + MORCEAU >= texte.length ? 1 : 0 });
		if (!r.bien) return false;
	}
	oublier(id);
	return poserMode(id, nom, "place");
}

export async function poserMode(id, nom, mode) {
	const i = await image(id);
	return !!i && (await api("forme", { id, texte: pixeliser(i, nom, mode) })).bien;
}

export const lireFichier = async (fichier) => ouvrirImage(await enAdresse(fichier));

const rgb = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
export function vignette(f, cote = 64) {
	const c = h("canvas", { width: cote, height: cote, "aria-hidden": "true" }), p = c.getContext("2d");
	if (f.image) { const i = f.dessin; if (i) { const petit = reduire(i, cote, true); p.drawImage(petit, 0, 0); } return c; }
	const portee = Math.max(1, f.anneau?.a || 0, ...f.boules.map((b) => Math.hypot(b.x, b.y, b.z) + Math.max(b.a, b.b, b.c) * .8)), r = cote / 2 / portee * .97, d = p.createImageData(cote, cote);
	const peaux = (f.peaux.length ? f.peaux : ["#3f8fb4", "#5a9a52"]).map(rgb), un = peaux[0], deux = peaux[1] || un, terre = f.motif === "terrain" ? [rgb("#3483ab"), rgb("#5a9a52")] : null, cp = Math.cos(.16), sp = Math.sin(.16), ca = Math.cos(.3), sa = Math.sin(.3);
	const tourner = (x, y, z) => { const v = y * cp + z * sp, w = z * cp - y * sp; return [x * ca + w * sa, v, w * ca - x * sa]; };
	const boules = f.boules.map((b) => ({ ...b, k: Math.cos(b.penche), s: Math.sin(b.penche), t: rgb(b.teinte) }));
	const pd = tourner(0, 0, -1);
	for (let j = 0; j < cote; j++) for (let i = 0; i < cote; i++) {
		const u = (i + .5 - cote / 2) / r, v = (cote / 2 - j - .5) / r, o = tourner(u, v, 5), reste = 1 - u * u - v * v;
		let mieux = 1e6, t = null, jour = 0;
		if (reste > 0) {
			mieux = 5 - Math.sqrt(reste);
			const m = [0, 1, 2].map((n) => o[n] + pd[n] * mieux), lon = Math.atan2(m[0], m[2]), lat = Math.asin(borne(m[1], -1, 1));
			const onde = Math.sin(m[0] * 7 + 2) * Math.sin(m[1] * 6 + 1) + Math.sin(m[2] * 5 + m[0] * 4) * .6;
			const autre = f.motif === "rayures" ? Math.sin(lon * 10) > 0 : f.motif === "damier" ? (Math.floor(lon * 3.82) + Math.floor(lat * 3.82)) & 1 : f.motif === "uni" ? 0 : onde > .3;
			t = terre ? terre[autre ? 1 : 0] : autre ? deux : un;
			jour = -u * .5 + v * .45 + Math.sqrt(reste) * .72;
		}
		for (const b of boules) {
			const tour = (x, y, z) => [(b.k * x + b.s * y) / b.a, (b.k * y - b.s * x) / b.b, z / b.c], q = tour(o[0] - b.x, o[1] - b.y, o[2] - b.z), w = tour(...pd);
			const aa = w[0] ** 2 + w[1] ** 2 + w[2] ** 2, bb = q[0] * w[0] + q[1] * w[1] + q[2] * w[2], e = bb * bb - aa * (q[0] ** 2 + q[1] ** 2 + q[2] ** 2 - 1);
			if (e < 0) continue;
			const k = (-bb - Math.sqrt(e)) / aa;
			if (k >= mieux) continue;
			mieux = k;
			t = b.t;
			const n = [(q[0] + w[0] * k) / b.a, (q[1] + w[1] * k) / b.b, (q[2] + w[2] * k) / b.c], l = Math.hypot(...n), nx = (b.k * n[0] - b.s * n[1]) / l, ny = (b.s * n[0] + b.k * n[1]) / l, nz = n[2] / l;
			jour = -nx * .4 + ny * .5 + nz * .7;
		}
		if (f.anneau && Math.abs(pd[1]) > .001) {
			const k = -o[1] / pd[1], q = Math.hypot(o[0] + pd[0] * k, o[2] + pd[2] * k);
			if (k < mieux && q > f.anneau.de && q < f.anneau.a) { t = rgb(f.anneau.teinte); jour = .5 + .3 * Math.sin(q * 30); }
		}
		if (t) d.data.set([...t.map((x) => x * (.34 + .74 * Math.max(0, jour))), 255], (j * cote + i) * 4);
	}
	p.putImageData(d, 0, 0);
	return c;
}
