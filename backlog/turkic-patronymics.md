# Turkic patronymics

Azerbaijani and other Turkic patronymics, such as `Мамед оглы` and `Гюльнара Ильхам кызы`, are written as two words and return no parts.

- The Russian locale could accept a patronymic of a given name followed by `оглы` (male) or `кызы` (female).
- The tokenizer would need to join the two words into one patronymic, or patterns would need a role for the second word.
