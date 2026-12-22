# Titles

Names with a title, such as `Dr. John Smith` or `Mrs Mary Smith`, return no parts, or the title as the given name, as in `г-жа Иванова`.

- A locale could list its titles, as it lists generational suffixes in `Locale.suffixes`, for the parser to take off the start of the name.
- Open question: whether a gendered title, such as `Mrs` or `г-жа`, is evidence of the gender.
- Open question: whether a title should be returned as a part of the result.
