import { describeName, describeVariants, parser } from "./names.ts"

console.log(
  JSON.stringify({
    parsed: describeName("Иванова Анна"),
    gender: parser.guessGender("John Smith"),
    fullNames: describeVariants("Bill").fullNames,
  }),
)
