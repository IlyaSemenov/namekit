# namekit

Parse a free-form personal name into its parts, infer its grammatical gender, and find variants of a given name.

```ts
import { createParser } from "namekit"
import { en, ru } from "namekit/locales"

const { parseName } = createParser([en, ru])

parseName("Smith, John Michael")
// { givenName: "John", familyName: "Smith", middleName: "Michael", patronymic: null, suffix: null, gender: "male", genderConfidence: "medium" }

parseName("Петрова Анна Сергеевна")
// { givenName: "Анна", familyName: "Петрова", middleName: null, patronymic: "Сергеевна", suffix: null, gender: "female", genderConfidence: "high" }
```

namekit is synchronous, works offline in browsers and on servers, and has no dependencies.
Its parser knows no language: each language plugs in as a locale that describes its names.
namekit ships [built-in locales](#create-a-parser), and you can [add your own](#add-a-language).
When a part of a name or its gender cannot be determined reliably, namekit returns `null` for it rather than a guess.

## Install

```sh
npm install namekit
```

namekit runs on Node.js 24 or newer, Bun 1.4 or newer, and in browsers.
The package is published as ESM only.

The type definitions require TypeScript 6.0 or newer.

## Usage

### Create a parser

Pass the locales of the names your users have to `createParser`, once in a module of your own, and use its functions everywhere:

```ts
// names.ts
import { createParser } from "namekit"
import { en, ru } from "namekit/locales"

export const { parseName, getGivenName, guessGender } = createParser([en, ru])
```

`namekit/locales` exports the built-in locales, each with the size it adds to a bundle, gzipped:

- `en`: English names in Latin script, about 12 kB;
- `ru`: Russian names in Cyrillic, about 8 kB.

The parser itself takes about 1.7 kB, and a tree-shaking bundler includes only the locales you import.

### Get the given name and gender

Call `parseName` with a full name as users type it, and take the given name and gender from its result.
Each is `null` when namekit cannot determine it reliably: use the full name when the given name is `null`, and a neutral wording when the gender is `null`.

```ts
const { givenName, gender } = parseName(employee.name)
const name = givenName ?? employee.name
const verb = gender === "female" ? "изменила" : gender === "male" ? "изменил" : "изменил(а)"
```

When you need only one of them, call `getGivenName` or `guessGender`, which return the same values:

```ts
getGivenName("Иванова Анна") // "Анна"
guessGender("Иванова Анна") // "female"

getGivenName("Саша") // "Саша"
guessGender("Саша") // null: Саша is both a male and a female name
```

#### Use with i18next

Pass the gender to i18next as the context, and put the wording for each gender in the translations:

```json
{
  "changed": "{{name}} изменил(а) задачу",
  "changed_male": "{{name}} изменил задачу",
  "changed_female": "{{name}} изменила задачу"
}
```

```ts
function getChangedMessage(fullName: string) {
  const { givenName, gender } = parseName(fullName)
  return i18next.t("changed", { name: givenName ?? fullName, context: gender ?? undefined })
}

getChangedMessage("Иванова Анна") // "Анна изменила задачу"
getChangedMessage("Петров Иван") // "Иван изменил задачу"
getChangedMessage("Саша") // "Саша изменил(а) задачу": the gender is unknown
getChangedMessage("Иванова") // "Иванова изменила задачу": the given name is unknown
```

### Parse a name

`parseName` returns every part of the name as written in the input, and `null` for a part that is absent or unknown:

- `givenName`: the given name, such as `Анна`; `null` when it is written as an initial.
- `familyName`: the family name, such as `Петрова`.
- `middleName`: the middle names, separated by a space, such as `Michael` in `John Michael Smith`.
- `patronymic`: the patronymic, such as `Сергеевна`.
- `suffix`: the generational suffix, such as `Jr.` or `III`.
- `gender`: `"male"` or `"female"`, the grammatical gender that the name implies.
- `genderConfidence`: how much evidence supports `gender`:
  - `"high"`: two or more parts of the name imply the gender, such as the given name and the family name of `Анна Петрова`, and none contradicts it.
  - `"medium"`: a single part implies the gender, such as the given name of `John Smith` or the family name of `Саша Иванова`, and none contradicts it.
  - `null`: `gender` is `null`.

Use `genderConfidence` to require more evidence where a mistake costs more, such as in a formal address to a customer:

```ts
const { gender, genderConfidence } = parseName(customer.name)
const greeting =
  genderConfidence !== "high" ? "Здравствуйте" : gender === "female" ? "Уважаемая" : "Уважаемый"
```

The parts keep the spelling and case of the input; namekit only trims whitespace, collapses whitespace between middle names to a space, and normalizes Unicode to NFC.

To get a result without the `null` fields, use a function such as [`pickBy` of Remeda](https://remedajs.com/docs/#pickBy), which removes `null` from the types too:

```ts
import { isNonNull, pickBy } from "remeda"

pickBy(parseName("John Smith"), isNonNull)
// { givenName: "John", familyName: "Smith", gender: "male", genderConfidence: "medium" }
```

### Recognized names

namekit recognizes these name orders for each locale:

- `en`: `John Smith`, `John Michael Smith` with up to two middle names, and `Smith, John Michael`.
- `ru`: `Анна Петрова`, `Петрова Анна`, `Анна Сергеевна`, `Петрова Анна Сергеевна`, `Анна Сергеевна Петрова`, `Петрова, Анна Сергеевна`, and a family name alone, such as `Иванова`.

It also reads:

- names in any case, with extra whitespace, and with `ё` or `е`: `СЕМЁНОВ Пётр` and `Семенов Петр`;
- initials, which it skips: `J. Smith` and `Иванов И. И.` have a family name but no given name, and `Qwerty J. Smith` has a given name missing from the dictionary;
- generational suffixes, with or without a period and a comma: `John Smith Jr.`, `John Smith, III`, `Smith, John, Jr.`, and `Smith Jr., John`;
- hyphenated names, also with the hyphen U+2010 or the non-breaking hyphen U+2011: `Mary-Jane`, `Анна-Мария`, and `Петров-Водкин`.

namekit returns no parts and no gender for an empty string and for words that cannot be a name, such as `user@example.com` or a name with digits or abbreviations like `Dr.`.
It returns no parts either for words that it finds no evidence for, such as `admin`.

### Find people by a short form of their name

To make a search for `Bill Smith` also find `William Smith`, pass the variants for the languages of your users' names to `createVariantLookup`, and search for the names that `getVariants` returns along with the one typed:

```ts
import { createVariantLookup } from "namekit"
import { enVariants } from "namekit/locales"

const { getVariants } = createVariantLookup([enVariants])

getVariants("William")
// { fullNames: [], shortForms: ["Bill", "Will", "Billy", "Willie", "Willy"], spellings: [] }

getVariants("Bill")
// { fullNames: ["William"], shortForms: [], spellings: [] }

getVariants("Stephen")
// { fullNames: [], shortForms: ["Steve", "Stevie"], spellings: ["Steven"] }
```

- `fullNames`: the full names that the name is a short form of.
- `shortForms`: the short forms of the name.
- `spellings`: other spellings of the name.

All lists are empty for a name without known variants.
A short form can have many full names, such as 12 for `Chris`, so take the first few when a long list makes your search slow or imprecise.

`getVariants` takes a given name alone, in any case.
Pass the given name directly when you have it: `getGivenName` can return `null` for a full name with a short form that the parser does not know, such as `Jen Smith`.

`getVariants` returns only direct relations: `Bill` does not give `Will`, although both are short forms of `William`.
To find other short forms too, look up each name in `fullNames`, collect its `shortForms`, leave out the names you already have, and rank the rest lower: `Bert` leads to `Al` through `Albert`, although a `Bert` can be a `Robert`.

`namekit/locales` exports the built-in variants, each with the size it adds to a bundle, gzipped:

- `enVariants`: common names of the US, about 9 kB;
- `ruVariants`: common Russian names, about 3 kB.

A tree-shaking bundler includes only the variants you import.

Each list starts with the most common names: full names and spellings are ordered by [public data](#data-sources), and short forms by the judgment of the namekit authors.

For another language, pass an object with a `getVariants` method of your own to `createVariantLookup`.

### Add a language

Define a locale for the language with `defineLocale` and pass it to `createParser`, alone or together with the built-in locales.
A locale tells which script its words use, in which orders its names are written, and what each word says about its role and gender:

```ts
import { createParser, defineLocale, type Gender } from "namekit"

const givenNames = new Map<string, Gender>([
  ["faelor", "male"],
  ["saelis", "female"],
])

// Elvish, a made-up language, has a given name and a patronymic of the father's name with `-dan` for a son and `-dis` for a daughter, such as `Saelis Faelordis`.
const elvish = defineLocale({
  script: /\p{Script=Latin}/u,
  patterns: ["G", "GP"],
  analyzeWord(word) {
    const key = word.toLowerCase()
    const given = givenNames.get(key)
    const patronymic = key.endsWith("dis") ? "female" : key.endsWith("dan") ? "male" : undefined
    return {
      ...(given && { given }),
      ...(patronymic && { patronymic }),
    }
  },
})

const { parseName } = createParser([elvish])

parseName("Saelis Faelordis")
// { givenName: "Saelis", familyName: null, middleName: null, patronymic: "Faelordis", suffix: null, gender: "female", genderConfidence: "high" }
```

`patterns` lists the orders in which the names are written, one letter per word:

- `G` for a given name, `F` for a family name, `M` for a middle name, and `P` for a patronymic;
- a comma where the input has its comma, such as `F,G` for `Smith, John`;
- at most one `G`, `F`, and `P` and at most one comma, with words on both sides of it: `defineLocale` throws otherwise.

When names in the language have generational suffixes, list them in `suffixes`, in lowercase and without a period, such as `suffixes: ["jr", "iii"]`.
namekit finds them at the end of a name or before a comma, so leave them out of `patterns`.
The suffixes of every locale you pass to `createParser` apply to all names, so do not list a word that is also a common name, such as `junior`: it would be read as a suffix at the end of a name.

`analyzeWord` returns the evidence for the roles that a word can fill:

- `given` for a known given name, such as an entry of a dictionary;
- `family` and `patronymic` for the form of the word, such as a suffix;
- `known` with the roles `family` and `patronymic` that you recognize as names and also return in the same result, such as `{ patronymic: "male", known: ["patronymic"] }` for a patronymic formed from a known given name: next to a known given name, such evidence weighs as much as the given name;
- no key for a role without evidence, and none for a middle name, which namekit finds by its position in a pattern.

The value of `given`, `family`, and `patronymic` is the gender the word implies, or `null` when it implies none; a patronymic always implies a gender.
namekit weighs this evidence the same way for every locale, as [the parsing algorithm](contributing/architecture.md#parsing) describes.

Locales of the same script share their evidence: with `elvish` and `en` together, an English family name ending in `-dan` can be read as a patronymic, such as `Jordan` in `Michael Jordan`.

## Limitations

- namekit reads a name as words separated by spaces, each of which is a given name, a family name, a middle name, a patronymic, or a generational suffix.
  Names that do not fit this model, such as Chinese names written without spaces or Arabic chains of patronymics, cannot be described by a locale.
- **Gender is a guess about grammar, not about a person.**
  namekit infers the grammatical gender that a name usually implies.
  It cannot know a person's gender identity, and a person's name can imply a gender they do not have.
  Let people state how they want to be addressed where it matters.
- Each built-in locale recognizes given names by a dictionary of common names.
  A name outside it gives no gender and is recognized only by its position next to a recognized family name, patronymic, or initial.
  A hyphenated given name outside it is recognized when all its parts are in it, such as `Анна-Мария`, and gets their gender, or none when they imply different genders, as in `Анна-Иван`.
- namekit does not support titles, such as `Dr.` or `Mrs`, and family names of several words, such as `García Márquez` or `van der Berg`.

### `en`

- The dictionary has the 4000 most frequent given names of US births since 1940.
- Genders follow US births, corrected by a curated list: short forms that men and women go by, such as `Alex`, and names of another gender in other languages, such as `Andrea`, are treated as unisex.
  The curated list also adds `Ilya`, a Russian male name outside the 4000.
- Family names have no recognizable form, so a name needs a recognized given name or an initial, such as `J. Smith`, and a name written family name first needs a comma: `Smith John` returns no parts.
- The recognized suffixes are `Jr`, `Jnr`, `Sr`, `Snr`, `II`, `III`, and `IV`.
  `V` cannot be told from an initial, so `John Smith V` returns no parts.
  A family name spelled like a suffix, such as `Ii`, is read as the suffix at the end of a name.
- Every name in Latin script is read as English, so a transliterated Russian name, such as `Dmitry Ivanov`, gets no evidence from its Russian form.
- `enVariants` covers about 1000 full names and spellings.
  It leaves out archaic short forms, such as `Dobbin` for `Robert`, equivalents in other languages, such as `Ivan` for `John`, and counterparts of the other gender, such as `Roberta` for `Robert`.

### `ru`

- The dictionary has about 1650 Russian and other Cyrillic given names, including common diminutives.
- A word with the form of a family name can be read as a family name even when it is not a name, such as `Админ`.
- A family name that is also a known given name can be mistaken for a given name, such as `Калина` in `Андрей Калина` and `Калина А.`, `Ким` in `Марина Ким`, and `Богдан` in `Богдан С.`.
- Family names and male patronymics share the ending `-ич`, so a given name with such a word alone is ambiguous:
  - after a known male or unisex given name, a word that is the patronymic of a known given name is read as a patronymic, even when it is a family name, such as `Абрамович` in `Роман Абрамович`;
  - after a female given name, it is read as a family name, as in `Анна Семенович`;
  - otherwise its role is left unknown, as in `Иван Бабич`, where `Бабич` is no patronymic of a known name, or `А. Семенович`.
- Turkic patronymics, such as `Мамед оглы`, are not supported.
- `ruVariants` covers about 250 full names and spellings.
  It leaves out archaic short forms and those that a suffix makes from another short form, such as `Сашка`, `Сашенька`, or `Серёга`.

## Versioning

namekit follows semantic versioning for its API and the structure and meaning of its results, but not for the result of a particular input.
A release can change how namekit parses some names, as its dictionaries and recognition rules improve.

## Data sources

namekit's code is licensed under the MIT License.
The dictionary of each locale is generated from a source and a curated list of the namekit authors under the MIT License:

- `en`: English given names and the shares of male and female births from the [US Social Security Administration](https://www.ssa.gov/oact/babynames/limits.html), a work of the US government in the public domain.
  The namekit authors curate `enVariants` and use the same data to order its full names and spellings.
- `ru`: Cyrillic given names and their genders from [Wikidata](https://www.wikidata.org), available under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
  The namekit authors curate `ruVariants` and use the numbers of people with each name from Wikidata to order its full names and spellings.
