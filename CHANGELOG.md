# namekit

## 0.3.0

### Minor Changes

- 0a26b46: Recognize about 180 more English given names, mostly short forms, such as `Jen` and `Zach`.
- d944959: Recognize about 120 more Russian given names, including `Данил`, `Марья`, and `Эдгар` and short forms such as `Зина` and `Гарик`.

### Patch Changes

- d944959: Leave the role of `Васич` in `Иван Васич` and `Юрич` in `Иван Юрич` unknown instead of returning them as patronymics.
- af01a51: Fix `Ronnie` and `Sammy`, also short for `Veronica` and `Samantha`, returned as male names.

## 0.2.0

### Minor Changes

- 265af30: Recognize generational suffixes such as `Jr.` and `III` and return them as `suffix` in the result of `parseName`; a custom locale lists its own in `suffixes`.
- 49c1ab5: Add `createVariantLookup` to find the full names, short forms, and other spellings of a given name, such as `Bill` for `William`.

## 0.1.0

### Minor Changes

- 0f8f583: Initial release.
