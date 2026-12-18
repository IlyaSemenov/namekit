# Words that are given and family names

A Russian family name that is also a known given name, such as `Калина`, `Богдан`, or `Герман`, can be mistaken for a given name:

- `Андрей Калина` is read as the given name `Калина` and the family name `Андрей`, as is `Калина Андрей`.
  Read given name first, the male `Андрей` contradicts the female family name form of `Калина` and incurs a 3-point penalty: 3 + 2 − 3 = 2.
  The reverse order puts `Андрей` in the family name slot without evidence and wins with the known given name `Калина`: 0 + 3 = 3.
- `Марина Ким` is read as the given name `Ким` and the family name `Марина`, as is `Ким Марина`.
  `Ким` is a known unisex given name and `Марина` also has a family name form, so the reverse order wins: 2 + 3 = 5 against 3 + 0 = 3.
- A family name with one initial is read as a given name and the initial of a patronymic.
  For `Калина А.` and `Бойко О.`, whose family names have a family name form, it scores 3 + 1 = 4 against 2 + 1 = 3 for a family name and the initial of a given name; for `Богдан С.` and `Герман А.`, without that form, 4 against 0 + 1 = 1.
  Wikidata lists `Бойко` as a Bulgarian given name.
  With two initials, as in `Калина А. Я.`, the word is read as a family name, since no pattern puts two initials after a given name.

Three simple rules fall short:

- Forbidding a known given name without a family name form in the family name slot, or penalizing it by more than 1, fixes `Андрей Калина`, but not `Марина Ким`, since the reverse order of `Марина Ким` has evidence for both slots.
- Preferring the given name first by more than 1 fixes `Андрей Калина` but keeps the error in `Калина Андрей`, where the family name comes first; preferring it unconditionally also breaks `Иванова Марина`.
- Removing such words from the dictionary fixes `Бойко О.` but loses the given name of `Бойко Борисов`.

To continue, compare candidate rules with `bun run evaluate` on both orders of the Russian forms and on a form that writes every sample, including those with a patronymic, as its family name and one initial; the "family name, initials" form writes one initial only for samples without a patronymic.
