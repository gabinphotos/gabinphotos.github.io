# Sources du site gabinphotos.fr

Cette branche contient la maquette et l'outil qui fabrique le site. Le site publié est dans la branche `main`.

- `site/index.html` : tous les textes, les galeries (`GAL`) et les compétitions (`COMPS`).
- `site/photos` et `site/galerie` : photos réduites et signées. Ne jamais mettre de photo originale ici.
- `outils/build.py` : fabrique une page par rubrique et par langue, avec titres, descriptions, données pour Google et plan du site.
- `outils/site.js` : diaporama, plein écran, menu et panneau de contact.

Pour fabriquer le site : `python3 outils/build.py`, puis copier le résultat dans la branche `main`
sans supprimer `README.md` ni le fichier de clé IndexNow (`261f…​.txt`).

À remettre quand le SIRET sera connu : adresse et SIRET dans les mentions légales, « Tarif sur devis »
et « Demander un devis club » dans « Travailler ensemble ».
