# Known-name evidence

Russian male patronymics and many family names share the ending `-ич`, such as `Сергеевич` and `Бабич`.
With equal weights for both forms, `Иван Сергеевич` had two readings of the same score, a given name with a family name and a given name with a patronymic, so namekit returned no patronymic: on the evaluation samples written as a given name and a patronymic, it found 187 of 1077 patronymics, all female.

A patronymic formed from a known given name, such as `Сергеевич` from `Сергей`, is better evidence than its ending.
The Russian locale derives the given name from the patronymic, by the regular endings and the irregular patronymics of a few names, such as `Павлович` from `Павел`, and looks it up in its dictionary.
It does not derive some short forms, such as `Яр`, whose supposed patronymics, such as `Ярович`, are rather family names.
It reports this through `WordEvidence.known`, which lists the roles `family` and `patronymic` whose evidence is a known name rather than the form of the word, and keeps the family name form of the same word.
In a reading with a known given name, which `WordEvidence.given` already defines as a known name, the parser weighs known evidence as much as the given name; elsewhere it weighs it as a form.

```ts
// `Сергеевич`
{ family: null, patronymic: "male", known: ["patronymic"] }
```

With it, namekit finds 1027 of the 1077 patronymics without a wrong one, and reads `Анна Семенович` as a given name and a family name, since a female given name contradicts a male patronymic.
The cost is a family name of the same form after a known given name alone: of 1485 samples written as a given name and a family name, it reads `Роман Абрамович` and `Владислав Павлович` as a given name and a patronymic.

## Alternatives

- Dropping the family name form of such a patronymic in the locale needs no change of the API, but loses that the word can be a family name.
  `Анна Семенович` became a given name and a patronymic with no gender, `Роман Аркадьевич Абрамович` and `Павлович В.` returned no parts, and three samples written as a given name and a family name got a wrong patronymic.
- Weighing known evidence as a known name in every reading also finds the patronymics after a given name missing from the dictionary, such as `Паата Юрьевич`: 2 more of the 1077 with the same derivation of given names.
  But it can incorrectly infer a male gender from a family name after an initial or an unrecognized given name: `А. Семенович` and `Айсель Павлович` got a male patronymic.
  Both inputs can refer to a woman.
- A field for this case only, such as `patronymicOfKnownName`, would serve one locale and need another field for the next known role, such as family names from a dictionary.
- A mechanism internal to the Russian locale would give the bundled locales evidence that a custom locale cannot express.
- A strength for every role, including `given`, would need a default for `given`, whose contract already means a known given name, and would let a locale weigh a given name as a form, which no locale needs.

Revisit the choice when a locale needs evidence weaker than a form, or weights other than these two.
