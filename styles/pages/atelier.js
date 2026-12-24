import { h, t, vider, icone, tirer, borne, accorderHumeur, garde } from "/outils.js";
import { etat, api, agir, relire } from "/donnees.js";
import { monde } from "/monde.js";
import { depeche } from "/panneaux.js";
import { maintenir } from "/effets.js";
import { analyser, charger, ecrire, versMonde, vignette, image, lireFichier, garderImage, poserMode, nommer, oublier } from "./formes.js";
import { PIECES, ANNEAUX, DEPART, assembler, tropPlein } from "./pieces.js";
import { AMBIANCES } from "./ambiances.js";

const ONGLETS = [["styles", "coeur", "Styles"], ["planete", "planete", "Planète"], ["couleurs", "plume", "Couleurs"], ["fond", "etoile", "Fond"], ["ecriture", "lettre", "Écriture"], ["boutons", "clavier", "Boutons"], ["images", "dossier", "Mes images"], ["partager", "sortie", "Partager"]];
const NUANCES = [["fond", "Fond"], ["panneau", "Panneaux"], ["choisi", "Sélection"], ["bord", "Bords"], ["clair", "Texte"], ["doux", "Texte discret"], ["accent", "Couleur forte"], ["bien", "Réussite"], ["alerte", "Alerte"]];
const lire = (cle) => etat.style?.[cle] || "";
const lignes = (o) => Object.entries(o).map(([c, v]) => `${c}: ${v}`).join("\n");
const toile = document.getElementById("monde");
let tenue = false, actif = false;

async function poser(valeurs, neuf) {
	const r = await agir("style", { texte: lignes(valeurs), neuf: neuf ? 1 : 0 });
	if (!r.bien) depeche({ genre: "alerte", texte: t("Je n'ai pas pu l'enregistrer.") });
	return r.bien;
}

const lum = (c) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((x) => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

export function atelier(racine, [voulu] = []) {
	let ici = ONGLETS.some(([o]) => o === voulu) ? voulu : garde.lire("atelier", "styles"), formes = [], dossier = "", kit = null, tour = 0, nuances = null;
	const menu = h("nav.atelier-menu", { "aria-label": t("L'atelier des styles") }), corps = h("section.plaque.atelier-corps", { tabindex: -1 });
	racine.append(menu, corps);
	actif = true;
	document.body.classList.add("planete-active");
	if (!tenue) {
		tenue = true;
		tirer(toile, {
			debut: () => { if (!actif) return false; monde.tenir(); toile.classList.add("tenue"); },
			bouge: (_x, _y, d) => { if (actif) monde.tirer(d.dx, d.dy, d.dt); },
			fin: () => { if (actif) monde.lacher(); toile.classList.remove("tenue"); }
		});
	}

	const groupe = (titre, note, ...boite) => h(".reglage", null, titre ? h("h3", null, titre) : null, note ? h("p", null, note) : null, ...boite);
	function choix(titre, valeurs, actuel, faire) {
		const boite = h(".choix", { role: "radiogroup", "aria-label": titre || t("Choix") });
		const peindre = () => vider(boite, valeurs.map(([v, nom]) => h("button", { type: "button", role: "radio", "aria-checked": String(actuel()) === String(v), onclick: async (e) => { const rang = [...boite.children].indexOf(e.currentTarget); await faire(v); if (boite.isConnected) { peindre(); boite.children[rang]?.focus({ preventScroll: true }); } } }, nom)));
		peindre();
		return titre ? groupe(titre, "", boite) : boite;
	}
	const choixStyle = (titre, cle, valeurs) => choix(titre, valeurs, () => lire(cle), (v) => poser({ [cle]: v }));
	const choixReglage = (titre, cle, valeurs) => choix(titre, valeurs, () => { const r = etat.reglages[cle]; return typeof r === "number" ? valeurs[r]?.[0] : r; }, (v) => agir("reglage", { cle, valeur: v }));

	const lister = async () => { const r = await api("formes"); if (r.bien) { formes = r.formes; dossier = r.dossier; } };
	const visuels = new Map();
	const visuel = (f, cote = 72) => {
		const place = h("span.vignette", { "aria-hidden": "true" });
		const cle = f.id + (f.mienne ? etat.tourStyle : "");
		if (!visuels.has(cle)) visuels.set(cle, charger(f.id).catch(() => null));
		visuels.get(cle).then((x) => { if (x) place.append(vignette(x, cote)); });
		return place;
	};

	function carte(f, choisi, faire, plus) {
		return h(".forme", { "data-oui": choisi || null },
			h("button", { type: "button", "aria-pressed": !!choisi, onclick: faire }, visuel(f), h("span", null, f.nom)), plus);
	}

	const jeter = (f) => h("button.jeter", { type: "button", "aria-label": t("Supprimer {0}", f.nom), "data-bulle": t("Supprimer"), onclick: async (e) => {
		const b = e.currentTarget;
		if (!b.classList.contains("sur")) { b.classList.add("sur"); b.textContent = t("Sûr ?"); setTimeout(() => { if (b.isConnected) { b.classList.remove("sur"); vider(b, icone("croix")); } }, 2600); return; }
		const vides = Object.fromEntries(["astre", "fond", "titre", "curseur"].filter((c) => lire(c) === f.id).map((c) => [c, ""]));
		if (Object.keys(vides).length) await poser(vides);
		await agir("forme", { id: f.id, texte: "" });
		oublier(f.id);
		await lister();
		peindre();
	} }, icone("croix"));

	async function recevoir(fichiers, apres) {
		let dernier = "";
		for (const fichier of fichiers) {
			if (!/^image\//.test(fichier.type)) { depeche({ genre: "alerte", texte: t("« {0} » n'est pas une image.", fichier.name) }); continue; }
			let id = nommer(fichier.name), n = 2;
			while (formes.some((f) => f.id === id)) id = nommer(fichier.name) + "-" + n++;
			const nom = fichier.name.replace(/\.[^.]+$/, "").slice(0, 40);
			try { if (await garderImage(id, nom, await lireFichier(fichier))) dernier = id; else throw new Error(id); } catch { depeche({ genre: "alerte", texte: t("Je n'arrive pas à lire « {0} ».", fichier.name) }); }
			await lister();
		}
		if (dernier) { await relire(); await apres(dernier); peindre(); }
	}

	function depot(texte, apres) {
		const champ = h("input.pour-lecteur", { type: "file", accept: "image/*", multiple: true, tabindex: -1, onchange: () => recevoir([...champ.files], apres) });
		const boite = h("button.depot", { type: "button", onclick: () => champ.click() }, icone("plus"), h("span", null, h("b", null, texte), h("small", null, t("Clique, ou fais glisser un fichier ici."))));
		boite.addEventListener("dragover", (e) => { e.preventDefault(); boite.classList.add("attend"); });
		boite.addEventListener("dragleave", () => boite.classList.remove("attend"));
		boite.addEventListener("drop", (e) => { e.preventDefault(); boite.classList.remove("attend"); recevoir([...e.dataTransfer.files], apres); });
		return h("div", null, boite, champ);
	}

	const dessins = () => formes.filter((f) => f.image || f.dessin);
	function choisirImage(titre, note, cle) {
		return groupe(titre, note, h(".formes", null,
			h(".forme", { "data-oui": !lire(cle) || null }, h("button", { type: "button", "aria-pressed": !lire(cle), onclick: () => poser({ [cle]: "" }).then(peindre) }, h("span.vignette.rien", null, icone("croix")), h("span", null, t("Aucune")))),
			dessins().map((f) => carte(f, lire(cle) === f.id, () => poser({ [cle]: f.id }).then(peindre))),
			depot(t("Mettre une image"), (id) => poser({ [cle]: id }))));
	}

	const VUES = {
		styles: () => [h(".ambiances", null, AMBIANCES.map(([id, nom, theme, style]) => {
			const c = etat.themes.find((x) => x.id === theme) || etat.palette[0], f = formes.find((x) => x.id === style.astre);
			const choisi = etat.reglages.couleurs === theme && lire("astre") === (style.astre || "") && lire("police") === (style.police || "");
			return h("button.ambiance", { type: "button", "aria-pressed": choisi, "--f": c.fond, "--p": c.panneau, "--a": c.accent, "--t": c.clair, onclick: async () => {
				await api("reglage", { cle: "accent", valeur: "theme" });
				await api("reglage", { cle: "couleurs", valeur: theme });
				await poser(style, true);
				peindre();
			} }, f ? visuel(f, 84) : h("span.vignette", null, h("i.globe")), h("span", null, h("b", null, t(nom)), h("small", null, c.nom)));
		}))],

		planete: () => kit ? creation() : [
			h(".formes", null,
				h(".forme", { "data-oui": !lire("astre") || null }, h("button", { type: "button", "aria-pressed": !lire("astre"), onclick: () => poser({ astre: "" }).then(peindre) }, h("span.vignette", null, h("i.globe")), h("span", null, t("Une planète")))),
				formes.map((f) => carte(f, lire("astre") === f.id, () => poser({ astre: f.id }).then(peindre), f.mienne ? jeter(f) : null))),
			h(".duo", null,
				h("button.depot", { type: "button", onclick: async () => { const f = formes.find((x) => x.id === lire("astre") && x.mienne), x = f && await charger(f.id); kit = structuredClone(x?.kit ? { ...x.kit, id: f.id, nom: f.nom } : DEPART); peindre(); } }, icone("plume"), h("span", null, h("b", null, t("Créer une tête")), h("small", null, t("Yeux, oreilles, chapeau, couleurs.")))),
				depot(t("Mettre une image"), (id) => poser({ astre: id }))),
			modeImage(),
			lire("astre") ? choixStyle(t("Le mouvement"), "geste", [["", t("Celui prévu")], ["balance", t("Se balance")], ["tourne", t("Fait le tour")]]) : choixReglage(t("Le type de planète"), "planete", [["terre", t("Terre")], ["ambre", t("Ambre")], ["glace", t("Glace")], ["braise", t("Braise")], ["violette", t("Violette")]]),
			choixReglage(t("La vitesse"), "vitesse", [["normale", t("Normale")], ["rapide", t("Rapide")], ["arretee", t("Arrêtée")], ["lente", t("Lente")]])],

		couleurs: () => nuances ? melanger() : [
			h(".themes", { role: "radiogroup", "aria-label": t("Couleurs") }, etat.themes.map((x) => h(".theme-carte", null,
				h("button.theme", { type: "button", role: "radio", "aria-checked": x.id === etat.reglages.couleurs, onclick: () => agir("reglage", { cle: "couleurs", valeur: x.id }).then(peindre) }, h("i.nuancier", { "--f": x.fond, "--p": x.panneau, "--a": x.accent, "--t": x.clair, "--b": x.bien }, h("i"), h("i"), h("i")), x.nom),
				/^mi?en-|^mes-couleurs$/.test(x.id) ? h("button.jeter", { type: "button", "aria-label": t("Supprimer {0}", x.nom), onclick: async () => { if (etat.reglages.couleurs === x.id) await api("reglage", { cle: "couleurs", valeur: "prune" }); await agir("theme", { id: x.id, texte: "" }); peindre(); } }, icone("croix")) : null))),
			h("button.depot", { type: "button", onclick: () => { nuances = { ...etat.palette[0], nom: "" }; peindre(); } }, icone("plume"), h("span", null, h("b", null, t("Créer mes couleurs")), h("small", null, t("Neuf couleurs, avec l'aperçu en direct.")))),
			choixReglage(t("Couleur forte"), "accent", [["theme", t("Celle du thème")], ["or", t("Or")], ["bleu", t("Bleu")], ["vert", t("Vert")], ["rose", t("Rose")], ["rouge", t("Rouge")], ["violet", t("Violet")], ["blanc", t("Blanc")]])],

		fond: () => [
			choisirImage(t("Une image derrière tout"), "", "fond"),
			lire("fond") ? choixStyle(t("Sa force"), "force", [["doux", t("Discrète")], ["", t("Moyenne")], ["fort", t("Entière")]]) : null,
			choixReglage(t("Ce qu'on voit"), "decor", [["planete", t("Planète et étoiles")], ["etoiles", t("Étoiles seules")], ["aucun", t("Rien")]]),
			choixReglage(t("Étoiles"), "etoiles", [["normal", t("Normal")], ["beaucoup", t("Beaucoup")], ["peu", t("Peu")]]),
			choixReglage(t("Étoiles filantes et comètes"), "filantes", [["oui", t("Oui")], ["non", t("Non")]])],

		ecriture: () => {
			const champ = (cle, texte, max, avant = {}) => h("input.champ-nom", { type: "text", maxlength: max, value: lire(cle), placeholder: texte, "aria-label": texte, autocomplete: "off", spellcheck: "false", onchange: (e) => poser({ ...avant, [cle]: e.target.value.replace(/\s+/g, " ").trim() }).then(peindre) });
			return [
				choixStyle(t("L'écriture"), "police", [["", t("Pixel")], ["machine", t("Terminal")], ["rond", t("Ronde")], ["livre", t("Livre")], ["main", t("À la main")], ["lisible", t("Très lisible")]]),
				groupe(t("Une police de ton ordinateur"), t("Écris son nom exact, par exemple Garamond."), champ("police-nom", t("Nom de la police"), 40, { police: "libre" })),
				choixStyle(t("La taille"), "taille", [["petit", t("Petite")], ["", t("Normale")], ["grand", t("Grande")], ["tres-grand", t("Très grande")]]),
				groupe(t("Le grand titre de l'accueil"), t("Laisse vide pour garder « Atlas des fous »."), champ("titre-texte", t("Ton titre"), 24)),
				choisirImage(t("Ou une image à la place du titre"), "", "titre")];
		},

		boutons: () => [
			h(".apercu", { "aria-hidden": "true" }, h("span.touche.or", null, t("Continuer")), h("span.touche", null, t("Voir")), h("span.touche.fine", null, t("Petit"))),
			choixStyle(t("Les coins"), "coins", [["", t("Pixel")], ["droit", t("Droits")], ["doux", t("Adoucis")], ["rond", t("Ronds")]]),
			choixStyle(t("Le relief"), "relief", [["", t("Épais")], ["leger", t("Léger")], ["plat", t("Aucun")]]),
			choix(t("Le ressenti"), [["sec", t("Sec")], ["souple", t("Souple")], ["rebondi", t("Rebondi")]], () => garde.lire("ressenti", "souple"), (v) => { garde.ecrire("ressenti", v); accorderHumeur(); }),
			choisirImage(t("Le curseur de la souris"), "", "curseur")],

		images: () => [
			depot(t("Ajouter des images"), () => {}),
			dessins().length ? h("ul.mes-images", null, dessins().map((f) => {
				const usages = [["astre", t("Planète")], ["fond", t("Fond")], ["titre", t("Titre")], ["curseur", t("Curseur")]];
				return h("li", null, visuel(f, 72), h("div", null, h("b", null, f.nom), h(".choix", null, usages.map(([cle, nom]) => h("button", { type: "button", "aria-pressed": lire(cle) === f.id, onclick: () => poser({ [cle]: lire(cle) === f.id ? "" : f.id }).then(peindre) }, nom)))), f.mienne ? jeter(f) : null);
			})) : h("p.note", null, t("Aucune image pour l'instant.")),
			groupe(t("Le dossier"), t("Tu peux aussi y déposer tes PNG toi-même. Ils apparaissent ici."), h("code.chemin", null, dossier))],

		partager: () => {
			const champ = h("input.pour-lecteur", { type: "file", accept: ".json,application/json", tabindex: -1, onchange: () => champ.files[0] && importer(champ.files[0]) });
			return [
				groupe(t("Donner mon style"), t("Un seul fichier avec tes couleurs, ta planète et tes images."), h("button.touche.or", { type: "button", onclick: exporter }, icone("sortie"), t("Enregistrer le fichier"))),
				groupe(t("Prendre un style"), t("Il remplace le tien. Enregistre le tien avant si tu y tiens."), h("button.touche", { type: "button", onclick: () => champ.click() }, icone("dossier"), t("Choisir un fichier")), champ),
				groupe(t("Tout remettre comme au début"), t("Tes images et tes créations restent."), maintenir(h("button.touche.fine.danger", { type: "button" }, h("i.niveau"), h("span", null, t("Maintiens pour remettre"))), async () => { await api("reglage", { cle: "couleurs", valeur: "prune" }); await poser({}, true); peindre(); }))];
		}
	};

	function modeImage() {
		const f = formes.find((x) => x.id === lire("astre"));
		if (!f || !f.mienne || !(f.image || f.dessin)) return null;
		let mode = "place";
		const boite = h("div");
		charger(f.id).then((x) => { mode = x?.image || "place"; vider(boite, choix(t("Ton image"), [["place", t("À la place de la planète")], ["autour", t("Collée sur la planète")]], () => mode, async (v) => { if (await poserMode(f.id, f.nom, v)) { mode = v; await relire(); } })); });
		return boite;
	}

	function essayer() { monde.vetir(versMonde(assembler(kit))); }

	function creation() {
		const couleur = (valeur, nom, faire) => h("input.pot", { type: "color", value: valeur, "aria-label": nom, "data-bulle": nom, oninput: (e) => { faire(e.target.value); essayer(); } });
		const rangee = (titre, valeurs, actuel, faire, ...pots) => h(".piece", null, h("h3", null, titre), h("div", null, h(".pots", null, pots), choix("", valeurs, actuel, (v) => { faire(v); essayer(); })));
		const nom = h("input.champ-nom", { type: "text", maxlength: 32, value: kit.nom || "", placeholder: t("Son nom"), "aria-label": t("Son nom"), autocomplete: "off", spellcheck: "false" });
		const alerte = h("p.note", { role: "status" });
		essayer();
		return [
			h(".creation-tete", null, h("h2", null, t("Créer une tête")), h("button.touche.fine", { type: "button", onclick: () => {
				const hasard = (l) => l[Math.floor(Math.random() * l.length)], teinte = () => "#" + [0, 0, 0].map(() => (70 + Math.floor(Math.random() * 180)).toString(16).padStart(2, "0")).join("");
				const garder = { id: kit.id, nom: kit.nom };
				do { kit = { ...garder, motif: hasard(["uni", "uni", "taches", "rayures", "damier"]), peau: teinte(), autre: teinte(), balance: true, anneau: [hasard(["aucun", "aucun", "aucun", "fin", "large"]), teinte()], ...Object.fromEntries(Object.entries(PIECES).map(([p, x]) => [p, [hasard(p === "yeux" ? Object.keys(x.formes).slice(1) : Object.keys(x.formes)), teinte()]])) }; } while (tropPlein(kit));
				peindre();
			} }, icone("hasard"), t("Au hasard"))),
			rangee(t("La peau"), [["uni", t("Unie")], ["taches", t("Taches")], ["rayures", t("Rayures")], ["damier", t("Damier")]], () => kit.motif, (v) => { kit.motif = v; }, couleur(kit.peau, t("Couleur"), (v) => { kit.peau = v; }), couleur(kit.autre, t("Deuxième couleur"), (v) => { kit.autre = v; })),
			...Object.entries(PIECES).map(([p, x]) => rangee(t(x.nom), Object.entries(x.formes).map(([v, [n]]) => [v, t(n)]), () => kit[p][0], (v) => { kit[p] = [v, kit[p][1]]; }, couleur(kit[p][1], t("Couleur"), (v) => { kit[p] = [kit[p][0], v]; }))),
			rangee(t("L'anneau"), Object.entries(ANNEAUX).map(([v, [n]]) => [v, t(n)]), () => kit.anneau[0], (v) => { kit.anneau = [v, kit.anneau[1]]; }, couleur(kit.anneau[1], t("Couleur"), (v) => { kit.anneau = [kit.anneau[0], v]; })),
			h(".garder", null, nom, h("button.touche.or", { type: "button", onclick: async () => {
				if (tropPlein(kit)) { alerte.textContent = t("Il y a trop de morceaux. Enlève un élément."); return; }
				const titre = nom.value.trim() || t("Ma création"), { id: ancien, nom: _, ...pur } = kit;
				let id = ancien || nommer(titre), n = 2;
				while (!ancien && formes.some((f) => f.id === id)) id = nommer(titre) + "-" + n++;
				const r = await api("forme", { id, texte: ecrire(assembler(pur, titre)) });
				if (!r.bien) { alerte.textContent = t("Je n'ai pas pu l'enregistrer."); return; }
				kit = null;
				await lister();
				await poser({ astre: id });
				peindre();
			} }, icone("coche"), t("Garder")), h("button.touche", { type: "button", onclick: () => { kit = null; remettre(); peindre(); } }, t("Annuler"))), alerte];
	}

	async function remettre() {
		const f = lire("astre") ? await charger(lire("astre")).catch(() => null) : null;
		monde.vetir(f ? versMonde(f, lire("geste")) : {});
	}

	function melanger() {
		const r = document.documentElement, avis = h("p.note", { role: "status" }), nom = h("input.champ-nom", { type: "text", maxlength: 32, value: nuances.nom, placeholder: t("Son nom"), "aria-label": t("Son nom"), autocomplete: "off", spellcheck: "false", oninput: () => { nuances.nom = nom.value; } });
		const montrer_ = () => {
			NUANCES.forEach(([c]) => r.style.setProperty("--" + c, nuances[c]));
			const dur = [["clair", "fond", 4.5], ["clair", "panneau", 4.5], ["clair", "choisi", 3.5], ["doux", "panneau", 3.5], ["accent", "fond", 3]].find(([a, b, m]) => contraste(nuances[a], nuances[b]) < m);
			avis.textContent = dur ? t("Attention : « {0} » se lit mal sur « {1} ».", ...dur.slice(0, 2).map((c) => t(NUANCES.find(([x]) => x === c)[1]))) : "";
		};
		montrer_();
		return [
			h("h2", null, t("Créer mes couleurs")),
			h(".nuances", null, NUANCES.map(([c, n]) => h("label", null, h("input.pot", { type: "color", value: nuances[c], oninput: (e) => { nuances[c] = e.target.value; montrer_(); } }), h("span", null, t(n))))),
			h(".apercu", { "aria-hidden": "true" }, h("span", null, t("Un texte normal")), h("span.bien", null, t("Une réussite")), h("span.mal", null, t("Une alerte")), h("span.touche.or.fine", null, t("Continuer"))),
			avis,
			h(".garder", null, nom, h("button.touche.or", { type: "button", onclick: async () => {
				const titre = nuances.nom.trim() || t("Mes couleurs"), id = "mien-" + nommer(titre).slice(0, 24);
				const x = await api("theme", { id, texte: `nom: ${titre}\n` + NUANCES.map(([c]) => `${c}: ${nuances[c]}\n`).join("") });
				if (!x.bien) { avis.textContent = t("Je n'ai pas pu l'enregistrer."); return; }
				nuances = null;
				await api("reglage", { cle: "accent", valeur: "theme" });
				await agir("reglage", { cle: "couleurs", valeur: id });
				peindre();
			} }, icone("coche"), t("Garder")), h("button.touche", { type: "button", onclick: () => { nuances = null; NUANCES.forEach(([c]) => r.style.setProperty("--" + c, etat.palette[0][c])); peindre(); } }, t("Annuler")))];
	}

	async function exporter() {
		const ids = [...new Set(["astre", "fond", "titre", "curseur"].map(lire).filter((id) => formes.some((f) => f.id === id && f.mienne)))], tout = { atlas: 1, style: etat.style || {}, theme: etat.palette[0], accent: etat.reglages.accent, formes: [] };
		for (const id of ids) {
			const f = await charger(id), i = f?.dessin && await image(id);
			tout.formes.push({ id, nom: f.nom || id, recette: f.image ? "" : ecrire(f), mode: f.image, image: i ? i.src : "" });
		}
		const lien = h("a", { href: "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(tout)), download: "mon-style.json" });
		document.body.append(lien);
		lien.click();
		lien.remove();
		depeche({ genre: "bien", texte: t("Ton style est enregistré dans « mon-style.json ».") });
	}

	async function pareille(id, f) {
		if (!formes.some((x) => x.id === id && x.mienne)) return false;
		const x = await charger(id), i = x?.dessin && await image(id);
		return i ? i.src === f.image && x.image === f.mode : !!x && !x.image && ecrire(x) === f.recette;
	}

	async function importer(fichier) {
		try {
			const tout = JSON.parse(await fichier.text()), noms = new Map();
			if (tout.atlas !== 1 || !tout.style || !tout.theme) throw new Error("style");
			for (const f of (tout.formes || []).slice(0, 8)) {
				let id = nommer(String(f.id)), n = 2;
				if (await pareille(id, f)) { noms.set(f.id, id); continue; }
				while (formes.some((x) => x.id === id)) id = nommer(String(f.id)) + "-" + n++;
				if (/^data:image\/(png|jpeg|webp|gif);base64,/.test(f.image)) {
					const i = new Image();
					i.src = f.image;
					await i.decode();
					if (!await garderImage(id, String(f.nom).slice(0, 40), i)) throw new Error(id);
					if (f.mode === "autour") await poserMode(id, String(f.nom).slice(0, 40), "autour");
				} else if (!(await api("forme", { id, texte: ecrire(analyser(String(f.recette))) })).bien) throw new Error(id);
				noms.set(f.id, id);
				await lister();
			}
			const titre = String(tout.theme.nom || t("Mes couleurs")).slice(0, 32), theme = "mien-" + nommer(titre).slice(0, 24);
			if (!(await api("theme", { id: theme, texte: `nom: ${titre}\n` + NUANCES.map(([c]) => `${c}: ${tout.theme[c]}\n`).join("") })).bien) throw new Error("theme");
			await api("reglage", { cle: "accent", valeur: "theme" });
			await api("reglage", { cle: "couleurs", valeur: theme });
			await poser(Object.fromEntries(Object.entries(tout.style).map(([c, v]) => [c, noms.get(v) || v])), true);
			depeche({ genre: "bien", texte: t("Le style est en place.") });
		} catch { depeche({ genre: "alerte", texte: t("Ce fichier n'est pas un style de l'Atlas.") }); }
		await lister();
		peindre();
	}

	function peindre() {
		if (!corps.isConnected && tour) return;
		const haut = corps.scrollTop;
		vider(menu, ONGLETS.map(([id, dessin, nom]) => h("button", { type: "button", "aria-current": id === ici ? "page" : null, onclick: () => montrer(id) }, icone(dessin), h("span", null, t(nom)))));
		vider(corps, VUES[ici]());
		corps.scrollTop = haut;
	}

	function montrer(id) {
		if (!ONGLETS.some(([o]) => o === id)) return;
		if (kit && id !== ici) remettre();
		kit = null;
		if (nuances) { nuances = null; NUANCES.forEach(([c]) => document.documentElement.style.setProperty("--" + c, etat.palette[0][c])); }
		ici = id;
		garde.ecrire("atelier", id);
		peindre();
		corps.scrollTop = 0;
		menu.querySelector("[aria-current]")?.focus({ preventScroll: true });
	}

	menu.addEventListener("keydown", (e) => {
		const s = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], k = ONGLETS.findIndex(([o]) => o === ici);
		if (!s) return;
		e.preventDefault();
		e.stopPropagation();
		montrer(ONGLETS[borne(k + s, 0, ONGLETS.length - 1)][0]);
	});
	lister().then(() => { tour++; peindre(); });
	return { montrer, maj() {}, fermer() { actif = false; document.body.classList.remove("planete-active"); if (kit) remettre(); } };
}
