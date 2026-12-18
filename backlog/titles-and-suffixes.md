# Titles and suffixes

Names with a title or a generational suffix, such as `Dr. John Smith`, `John Smith Jr.`, or `Brendan Sexton III`, return no parts, or the suffix as the family name.

- A locale could declare titles and suffixes that the parser skips, as it skips initials.
- Gendered titles, such as `Mrs` or `г-жа`, could give gender evidence.
- Open question: whether a title should be returned as a part of the result.
