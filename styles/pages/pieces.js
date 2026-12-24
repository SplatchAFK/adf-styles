const b = (x, y, z, a, h, c, teinte, penche = 0) => ({ x, y, z, a, b: h, c, penche, teinte });
const deux = (x, y, z, a, h, c, teinte, penche = 0) => [b(x, y, z, a, h, c, teinte, penche), b(-x, y, z, a, h, c, teinte, -penche)];
const NOIR = "#1c1420", BLANC = "#fbf8ef";
const foncer = (x, k = .72) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(x.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");

export const PIECES = {
	yeux: { nom: "Les yeux", teinte: "#37b98a", formes: {
		aucun: ["Aucun", () => []],
		ronds: ["Ronds", () => [...deux(.37, .24, .88, .12, .15, .08, NOIR), ...deux(.34, .3, .94, .04, .045, .04, BLANC)]],
		grands: ["Grands", (c) => [...deux(.38, .24, .84, .24, .27, .14, BLANC), ...deux(.37, .24, .95, .13, .15, .07, c), ...deux(.37, .24, 1, .065, .08, .05, NOIR)]],
		fatigues: ["Fatigués", (c) => [...deux(.38, .2, .85, .22, .2, .13, BLANC), ...deux(.38, .16, .96, .09, .09, .05, NOIR), ...deux(.38, .31, .88, .25, .12, .16, c)]],
		cyclope: ["Un seul", (c) => [b(0, .2, .84, .38, .38, .24, BLANC), b(0, .2, 1.04, .2, .2, .07, c), b(0, .2, 1.1, .1, .12, .05, NOIR)]],
		lunettes: ["Lunettes", (c) => [...deux(.37, .2, .88, .29, .25, .1, NOIR), ...deux(.37, .2, .95, .23, .19, .07, c), b(0, .24, 1, .1, .03, .04, NOIR)]]
	} },
	oreilles: { nom: "Les oreilles", teinte: "#e79a4b", formes: {
		aucun: ["Aucune", () => []],
		pointues: ["Pointues", (c) => deux(.6, .88, 0, .25, .46, .16, c, -.32)],
		rondes: ["Rondes", (c) => deux(.7, .76, 0, .31, .31, .2, c)],
		longues: ["Longues", (c) => deux(.36, 1.3, 0, .19, .62, .13, c, -.12)],
		tombantes: ["Tombantes", (c) => deux(.98, .02, .1, .2, .56, .24, c, .14)],
		cornes: ["Cornes", (c) => deux(.52, 1, 0, .11, .36, .11, c, -.45)],
		antennes: ["Antennes", (c) => [...deux(.38, 1.2, 0, .03, .34, .03, NOIR, -.3), ...deux(.49, 1.55, 0, .1, .1, .1, c)]]
	} },
	nez: { nom: "Le nez", teinte: "#f28c28", formes: {
		aucun: ["Aucun", () => []],
		bec: ["Bec", (c) => [b(0, -.14, 1.02, .42, .12, .46, c), b(0, -.28, .94, .32, .08, .36, foncer(c))]],
		pointu: ["Bec pointu", (c) => [b(0, -.1, 1.12, .15, .13, .42, c)]],
		boule: ["Boule", (c) => [b(0, -.06, 1.04, .15, .14, .12, c)]],
		museau: ["Museau", (c) => [b(0, -.2, 1, .27, .2, .32, c), b(0, -.12, 1.32, .1, .08, .07, NOIR)]],
		groin: ["Groin", (c) => [b(0, -.12, 1, .28, .21, .14, c), ...deux(.1, -.12, 1.13, .045, .07, .03, foncer(c, .45))]]
	} },
	bouche: { nom: "La bouche", teinte: "#8a2f45", formes: {
		aucun: ["Aucune", () => []],
		trait: ["Petit trait", (c) => [b(0, -.46, .9, .2, .028, .06, c)]],
		ouverte: ["Ouverte", (c) => [b(0, -.47, .86, .2, .14, .08, c)]],
		crocs: ["Crocs", (c) => [b(0, -.47, .86, .32, .07, .08, c), ...deux(.16, -.52, .92, .04, .09, .04, BLANC)]],
		moustache: ["Moustache", (c) => deux(.23, -.32, .96, .28, .09, .08, c, .25)],
		barbe: ["Barbe", (c) => [b(0, -.74, .56, .5, .44, .3, c)]]
	} },
	dessus: { nom: "Sur la tête", teinte: "#c9303a", formes: {
		aucun: ["Rien", () => []],
		houppe: ["Houppe", (c) => [b(0, 1.08, 0, .11, .28, .13, c, .25), b(.14, 1.02, -.02, .08, .22, .1, c, -.5), b(-.13, 1.03, 0, .08, .2, .1, c, .7)]],
		chapeau: ["Chapeau", (c) => [b(0, .96, 0, .74, .1, .74, "#2d2440"), b(0, 1.28, 0, .46, .44, .46, "#2d2440"), b(0, 1.06, 0, .48, .1, .48, c)]],
		couronne: ["Couronne", () => [b(0, .92, 0, .5, .12, .5, "#f2c53d"), ...deux(.4, 1.12, .2, .08, .2, .08, "#f2c53d"), b(0, 1.12, .46, .08, .22, .08, "#f2c53d"), b(0, .96, .49, .07, .07, .05, "#e8443f")]],
		bonnet: ["Bonnet", (c) => [b(0, .74, -.04, .8, .5, .8, c), b(0, 1.32, -.04, .17, .17, .17, BLANC)]],
		pousse: ["Petite pousse", () => [b(0, 1.12, 0, .035, .2, .035, "#5c8a34"), ...deux(.17, 1.32, 0, .19, .07, .1, "#74b43c", .35)]]
	} },
	joues: { nom: "Les joues", teinte: "#f2a0a8", formes: {
		aucun: ["Aucune", () => []],
		roses: ["Colorées", (c) => deux(.64, -.1, .74, .16, .1, .08, c)],
		vibrisses: ["Moustaches de chat", (c) => [...deux(.74, -.18, .8, .36, .014, .014, c, .12), ...deux(.74, -.29, .76, .34, .014, .014, c, -.1)]]
	} }
};
export const ANNEAUX = { aucun: ["Aucun"], fin: ["Fin", 1.5, 1.72], large: ["Large", 1.35, 2.15] };
export const DEPART = { motif: "uni", peau: "#6fc3a0", autre: "#4f9c7d", yeux: ["grands", "#37b98a"], oreilles: ["rondes", "#6fc3a0"], nez: ["boule", "#e8836b"], bouche: ["trait", "#33574a"], dessus: ["aucun", "#c9303a"], joues: ["roses", "#f2a0a8"], anneau: ["aucun", "#e8cf9c"], balance: true };

export function assembler(kit, nom = "") {
	const boules = Object.keys(PIECES).flatMap((p) => (PIECES[p].formes[kit[p]?.[0]] || PIECES[p].formes.aucun)[1](kit[p]?.[1] || PIECES[p].teinte));
	const a = ANNEAUX[kit.anneau?.[0]];
	return { nom, motif: kit.motif, peaux: [kit.peau, kit.autre], boules: boules.slice(0, 18), anneau: a && a[1] ? { de: a[1], a: a[2], teinte: kit.anneau[1] } : null, balance: kit.balance, image: "", teintes: [], lignes: [], kit };
}
export const tropPlein = (kit) => Object.keys(PIECES).reduce((n, p) => n + (PIECES[p].formes[kit[p]?.[0]] || PIECES[p].formes.aucun)[1](kit[p]?.[1] || "#808080").length, 0) > 18;
