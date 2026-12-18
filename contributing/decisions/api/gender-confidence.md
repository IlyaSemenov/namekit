# Gender confidence levels

A consumer needs to tell how much evidence supports an inferred gender, such as to address a customer formally only when several parts of the name agree on it.
`ParsedName` reports `gender` with a `genderConfidence` of `high` when two or more parts of the name imply the gender and `medium` when one does; it returns no gender at all when the evidence is absent or contradictory.

Parsing has no confidence of its own: a part is returned only when all the best-supported readings agree on it, so a part is either supported or `null`.

## Alternatives

- A single `confidence` for the whole result would mix two questions: `Саша` is parsed as a given name but has no gender.
- A numeric probability would need calibrated frequencies that the dictionaries do not have, and would invite thresholds that mean nothing.
- A `low` level for weak evidence would return the guesses that namekit is designed to withhold: its dictionaries give a gender only to names that imply it, and a statistical source suits consumers who want such guesses.
- A list of the parts that imply the gender would be precise but harder to use than two named levels, and would expose the internals of the evidence.
