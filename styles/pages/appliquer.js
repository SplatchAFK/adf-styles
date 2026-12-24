import { h } from "/outils.js";
import { monde } from "/monde.js";
import { charger, image, reduire, versMonde } from "./formes.js";

const racine = document.documentElement;
const REGLES = { police: ["machine", "rond", "livre", "main", "lisible", "libre"], taille: ["petit", "grand", "tres-grand"], coins: ["droit", "doux", "rond"], relief: ["leger", "plat"] };
let astre = "", tenture = "", tour = 0, dessine = "";

export async function appliquer(style, marque = 0) {
	const moi = ++tour;
	if (!document.getElementById("feuille-styles")) document.head.append(h("link", { id: "feuille-styles", rel: "stylesheet", href: "/outils/styles/atelier.css" }));
	for (const [cle, valeurs] of Object.entries(REGLES)) valeurs.includes(style[cle]) ? racine.dataset[cle] = style[cle] : delete racine.dataset[cle];
	const nom = style.police === "libre" ? (style["police-nom"] || "").replace(/["\\;{}]/g, "") : "";
	nom ? racine.style.setProperty("--police-libre", `"${nom}"`) : racine.style.removeProperty("--police-libre");
	const cle = [style.astre, style.geste, marque].join();
	if (cle !== astre) {
		astre = cle;
		const f = style.astre ? await charger(style.astre).catch(() => null) : null;
		if (moi !== tour) { astre = ""; return; }
		monde.vetir(f ? versMonde(f, style.geste) : {});
	}
	const fond = [style.fond, style.force].join();
	if (fond !== tenture) {
		tenture = fond;
		const i = style.fond ? await image(style.fond) : null;
		if (moi !== tour) { tenture = ""; return; }
		monde.tendre(i, { doux: .35, fort: 1 }[style.force] || .65);
	}
	if (style.curseur !== dessine) {
		dessine = style.curseur;
		const i = style.curseur ? await image(style.curseur) : null;
		if (moi !== tour) { dessine = ""; return; }
		i ? racine.style.setProperty("--curseur", `url("${reduire(i, 32).toDataURL("image/png")}") 4 4, auto`) : racine.style.removeProperty("--curseur");
		racine.classList.toggle("a-curseur", !!i);
	}
}

export async function titre(style) {
	if (style.titre) { const i = await image(style.titre); if (i) return h("img.titre-mien", { src: i.src, alt: "" }); }
	return style["titre-texte"] ? h("p.titre-mien", { "aria-hidden": "true" }, style["titre-texte"]) : null;
}

export function defaire() {
	tour++;
	astre = tenture = dessine = "";
	Object.keys(REGLES).forEach((c) => delete racine.dataset[c]);
	racine.classList.remove("a-curseur");
	monde.vetir({});
	monde.tendre(null);
}
