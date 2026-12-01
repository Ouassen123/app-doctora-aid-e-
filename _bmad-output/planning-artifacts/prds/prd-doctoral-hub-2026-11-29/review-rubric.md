# PRD Quality Review — DOCTORAL HUB

## Overall verdict

PRD solide et exploitable en aval : thèse stratégique claire (boucle lecture → analyse → premier papier), exigences testables sur les points critiques (complétion manuelle, isolation RLS, non-fabrication), et un découpage V1/V1-ultérieure/hors-scope honnête. Risques résiduels : définition d'« analysé » à verrouiller en UX (assumption tracée) et un encadrement léger du quota fichiers.

## Decision-readiness — strong

Les décisions sont tranchées, pas esquivées : rôle Admin sans accès recherche (§8 — le trade-off « support impossible sans consentement » est assumé), quota 2 Go borné, objectifs 1j/7sem avec justification du défaut, inscription libre avec garde-fou désactivation. Les Open Questions (§12) sont réellement ouvertes et datées par phase.

## Substance over theater — strong

Deux personas (rida, Yasmine) qui portent chacune des UJs distinctes — Yasmine existe pour tester la non-spécialisation disciplinaire, pas pour décorer. Les NFRs ont des seuils (2 s dashboard, 5 s autosave, quota). Pas de moat technologique fabriqué : le brief et le PRD assument « exécution verticale ».

## Strategic coherence — strong

La thèse (la continuité de lecture capitalisée mène au premier papier) porte tout : SM-1 mesure des articles *analysés*, pas de l'activité ; SM-C1 interdit d'optimiser les PDF ouverts — la contre-métrique bloque directement le gaming de la North Star. Le scope MVP (expérience complète de la boucle) est cohérent avec la thèse.

## Done-ness clarity — adequate → strong après corrections

Chaque FR critique a des conséquences testables. Corrections appliquées en revue : conséquences ajoutées à FR-23 (autosave ≤ 5 s), FR-25 (filtrage par couleur), FR-27 (périmètre recherche), FR-31 (sémantique du report), FR-42 (horaires indépendants). FR restants sans bloc de conséquences (FR-13, FR-24, FR-26, FR-36, FR-40/41, FR-43/45, FR-47–50) sont des capacités plates dont le « done » est évident — acceptable, non bloquant.

### Findings

- **[medium]** Assertions trop plates dans FR-36/FR-49 (§4.7, §4.9) — « exploite », « agrégés » sans borne. *Fix différé :* les stories préciseront les sources autorisées (fiches complètes uniquement ?).
- **[low]** NFR-3 « connexion mobile courante » — adjectivé. *Fix :* préciser en architecture (ex. 4G, latence cible API).

## Scope honesty — strong

Non-Goals explicites (§5), tiers V1 initiale / V1 ultérieure / hors-V1 conformes à la consigne utilisateur, assumptions inline + index §13, aucune suppression silencieuse de la spec (téléphone optionnel tracé comme changement).

## Downstream usability — strong

Glossaire utilisé uniformément après normalisation « Fiche d'analyse » ; IDs FR-1→53 contigus, UJ-1→5 avec protagonistes nommés, SM-1→5 + SM-C1→C3, ISO-1→5, NFR-1→11. Cross-refs résolues (FR-21→FR-32, FR-37→FR-16, UJ-2→FR-32).

## Shape fit — strong

SaaS multi-user + UX centrale + chain-top (PRD → UX → architecture → stories) : UJs load-bearing, matrice RLS §8 adaptée aux consignes explicites de l'utilisateur.

## Mechanical notes

- Dérive « fiche des 10 questions » → « Fiche d'analyse » corrigée (UJ-2, SM-1).
- Index §13 : les 5 assumptions ont maintenant leur tag inline correspondant.
- Aucune rupture d'ID ; aucun doublon.
