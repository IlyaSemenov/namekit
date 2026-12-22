# Null for absent parts

`parseName` returns every field of `ParsedName` for every name, with `null` for a part that is absent or unknown, and `getGivenName` and `guessGender` return `null` in the same cases.
A field for a part that few names have, such as `suffix`, follows the same rule.

```ts
parseName("John Smith")
// { givenName: "John", familyName: "Smith", middleName: null, patronymic: null, suffix: null, gender: "male", genderConfidence: "medium" }
```

The cost is noise: English names carry `patronymic: null`, Russian names carry `suffix: null`, and each new field changes the result of every name.
In JSON, the result above takes 135 bytes, and 85 bytes without its `null` fields.
The number of fields grows with the roles that namekit tells apart rather than with the languages: `оглы` in `Мамед оглы` would be a part of the patronymic, and the only new role in the [backlog](../../../backlog.md) is a [title](../../../backlog/titles.md).

A complete result replaces an earlier one completely.
If the fields were left out, `{ ...parseName("Анна Петрова"), ...parseName("Саша") }` would keep the family name `Петрова`, the gender `female`, and the confidence `high` for `Саша`.
The same happens in a database: Prisma and Drizzle leave a column unchanged when its value in an update is `undefined`, so a renamed person would silently keep the old middle name, while `null` clears it.

The decision weighs these mistakes: TypeScript reports a `null` passed where only `undefined` is accepted, but a stale part can stay unnoticed for years.
`null` is not safe for every use either: a consumer that adds parsed parts to a record it already has, such as `J. Smith` to a record with the given name `John`, has to skip the `null` fields itself.

## Alternatives

- Leaving out the absent fields and returning `undefined` from the functions gives short results that a new field does not change for the names without it, which helps snapshots and comparisons.
  It also allows `const { givenName = fullName } = parseName(fullName)` and passing the gender to an optional parameter as it is.
  But it leaves stale values in the updates above, which the types do not catch, since such an update accepts a missing field.
- Leaving out only rare fields, such as `suffix`, would give the result two rules without a reason that a consumer could remember: which fields are rare depends on the names of its users.
- Returning only the fields that the chosen locales can produce would complicate the types, and a parser of several locales, such as `createParser([en, ru])`, would still have almost all fields.
- Returning every field with `undefined` in place of `null` keeps JSON short and replaces an earlier result in a spread, but an update of a database still skips the field, and the result has other keys after it is written to JSON and read back.
- An option of `createParser` that leaves out the absent fields would let each consumer choose.
  But the types of the parser and its result would depend on the option, `getGivenName` and `guessGender` would have to follow it or disagree with `parseName`, and the stale values above would return for those who turn it on.
  It changes only the form of the result, which a consumer can do in a wrapper of its own, and it can be added later without breaking the API, while removing it would break it.
- A helper exported by the package, such as `omitNulls(parseName(name))`, would leave the types of the parser alone, show the choice at the call, and stay out of the bundle of a consumer that does not import it.
  But removing `null` fields is not specific to names: general-purpose libraries have such functions with exact types, and the README shows one, so the helper would add a public contract without a need of its own.

How consumers use the results is an assumption: no usage data is available.
Revisit the choice before 1.0 if consumers mostly take single parts for texts, search, or adding to existing data and often filter out the `null` fields, or if many new roles appear that most names do not have.
If only some consumers ask for short results, reconsider the helper, which can also be added later without breaking the API.
