# Writing v3 Calibration — rubric-only-2026-12-18

Generated: 2026-12-18T10:01:33.663Z

## Baseline model / config

- Engine: 3.0.0
- Model: gpt-4o-2024-08-06
- Temperature: 0
- Response format: json_schema

## Status: complete

## Expected vs actual matrix

| Case | Exp C | Act C | Exp CA | Act CA | Exp O | Act O | Exp L | Act L | Exp /20 | Act /20 | Profile | Validation |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| G-01 | 4 | 3 | 3 | 3 | 3 | 2 | 3 | 2 | 13 | 10 | no | passed |
| G-02 | 3 | 3 | 3 | 2 | 3 | 2 | 3 | 2 | 12 | 9 | no | passed |
| G-03 | 5 | 5 | 5 | 4 | 4 | 4 | 5 | 4 | 19 | 17 | no | passed |
| G-04 | 5 | 5 | 3 | 3 | 3 | 3 | 3 | 3 | 14 | 14 | yes | failed |
| G-05 | 5 | 5 | 3 | 3 | 3 | 3 | 3 | 2 | 14 | 13 | no | failed |
| G-06 | 5 | 5 | 3 | 3 | 4 | 3 | 3 | 2 | 15 | 13 | no | passed |
| G-07 | 5 | 3 | 2 | 3 | 2 | 2 | 2 | 2 | 11 | 10 | no | failed |
| G-08 | 5 | 3 | 3 | 3 | 4 | 2 | 3 | 3 | 15 | 11 | no | failed |
| G-09 | 5 | 4 | 5 | 3 | 5 | 3 | 5 | 3 | 20 | 13 | no | failed |
| G-10 | 5 | 5 | 4 | 4 | 4 | 4 | 3 | 3 | 16 | 16 | yes | failed |
| G-11 | 4 | 3 | 3 | 3 | 2 | 3 | 2 | 2 | 11 | 11 | no | passed |
| G-12 | 5 | 4 | 3 | 3 | 4 | 3 | 3 | 2 | 15 | 12 | no | passed |

## Aggregate

- Exact profiles matched: 2 / 12
- Exact criterion marks matched: 24 / 48
- Content accuracy: 50.0%
- Communicative Achievement accuracy: 66.7%
- Organisation accuracy: 41.7%
- Language accuracy: 41.7%
- Mean abs deviation: C 0.67 · CA 0.42 · O 0.75 · L 0.67
- Same-total wrong-profile cases: G-11
- Validation failures: 6

## Quote-binding diagnostics

### G-01

_No binding diagnostics captured (assessment assembled or no payload)._

### G-02

_No binding diagnostics captured (assessment assembled or no payload)._

### G-03

_No binding diagnostics captured (assessment assembled or no payload)._

### G-04

Attempt 1: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | the prince rejected it and decided to leave the palace instead. |
| content | 0 | 1 | bound | — | Surprisingly, it didn’t work that way for little Gautama who in the futu |
| content | 1 | 1 | bound | — | High recommended as something to read before going to bed! |
| communicative_achievement | 1 | 1 | bound | — | High recommended as something to read before going to bed! |
| organisation | 0 | 1 | bound | — | Surprisingly, it didn’t work that way for little Gautama who in the futu |
| organisation | 1 | 1 | bound | — | One day, the king asked him to get married but the prince rejected it an |
| language | 0 | 1 | bound | — | Surprisingly, it didn’t work that way for little Gautama who in the futu |
| language | 1 | 1 | bound | — | High recommended as something to read before going to bed! |
| language | 0 | 1 | bound | — | fasilities |

Attempt 2: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | the prince rejected it and decided to leave the palace instead. |
| content | 1 | 1 | bound | — | most of people will celebrate and enjoy every single right that they hav |
| content | 1 | 1 | bound | — | High recommended as something to read before going to bed! |
| communicative_achievement | 1 | 1 | bound | — | This book is suitable for you who like to read about someone’s autobiogr |
| communicative_achievement | 1 | 1 | bound | — | High recommended as something to read before going to bed! |
| organisation | 1 | 1 | bound | — | Surprisingly, it didn’t work that way for little Gautama who in the futu |
| organisation | 1 | 1 | bound | — | One day, the king asked him to get married but the prince rejected it an |
| language | 1 | 1 | bound | — | What would you do if you were born as a prince with all the exclusive fa |
| language | 1 | 1 | bound | — | High recommended as something to read before going to bed! |

Attempt 3: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | the prince rejected it and decided to leave the palace instead. |
| content | 0 | 1 | bound | — | most of people will celebrate and enjoy every single right that they hav |
| content | 1 | 1 | bound | — | High recommended as something to read before going to bed! |
| communicative_achievement | 1 | 1 | bound | — | High recommended as something to read before going to bed! |
| communicative_achievement | 0 | 1 | bound | — | What would you do if you were born as a prince with all the exclusive fa |
| organisation | 1 | 1 | bound | — | One day, the king asked him to get married but the prince rejected it an |
| organisation | 1 | 1 | bound | — | This book is suitable for you who like to read about someone’s autobiogr |
| language | 1 | 1 | bound | — | facilities |
| language | 0 | 1 | bound | — | who in the future would be a Buddah. |
| language | 0 | 1 | bound | — | fasilities |
| language | 1 | 1 | bound | — | High recommended |

### G-05

Attempt 1: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | The most useful thing i have learned is surely speaking English. |
| content | 1 | 1 | bound | — | my teacher is awesome but strict, so i have to study constantly. |
| content | 2 | 1 | bound | — | In order to get in a conversation with a stranger from other country, yo |
| communicative_achievement | 1 | 1 | bound | — | The most useful thing i have learned is surely speaking English. |
| communicative_achievement | 2 | 1 | bound | — | In order to get in a conversation with a stranger from other country, yo |
| organisation | 1 | 1 | bound | — | The most useful thing i have learned is surely speaking English. |
| organisation | 3 | 1 | bound | — | All in all, i enjoy speaking it, writing it, and I’m very glad I got to  |
| language | 1 | 1 | bound | — | I’ve been studing English for nine years till now. |
| language | 1 | 1 | bound | — | i enjoy wathing TV and movies on English. |

Attempt 2: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | The most useful thing i have learned is surely speaking English. |
| content | 5 | 1 | bound | — | my teacher is awesome but strict |
| content | 7 | 1 | bound | — | watching movies, TV shows |
| content | 13 | 1 | bound | — | English is the most spoken language across the world. |
| content | 18 | 1 | bound | — | I want to study abroad when i finish highschool, so i’ll defenetly need  |
| communicative_achievement | 0 | 1 | bound | — | The most useful thing I have ever learned |
| communicative_achievement | 1 | 1 | bound | — | The most useful thing i have learned is surely speaking English. |
| organisation | 2 | 1 | bound | — | I’ve been studing English for nine years till now. |
| organisation | 13 | 1 | bound | — | English is the most spoken language across the world. |
| language | 2 | 1 | bound | — | I’ve been studing English for nine years till now. |
| language | 8 | 1 | bound | — | Allso cartoons when i was younger. |
| language | 18 | 1 | bound | — | i’ll defenetly need English. |

Attempt 3: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | The most useful thing i have learned is surely speaking English. |
| content | 1 | 1 | bound | — | my teacher is awesome but strict |
| content | 1 | 1 | bound | — | watching movies, TV shows. |
| content | 2 | 1 | bound | — | English is the most spoken language across the world. |
| content | 2 | 1 | bound | — | I want to study abroad when i finish highschool, so i’ll defenetly need  |
| communicative_achievement | 0 | 1 | bound | — | The most useful thing I have ever learned |
| communicative_achievement | 1 | 1 | bound | — | The most useful thing i have learned is surely speaking English. |
| organisation | 1 | 1 | bound | — | I’ve been studing English for nine years till now. |
| organisation | 2 | 1 | bound | — | English is the most spoken language across the world. |
| language | 1 | 1 | bound | — | I’ve been studing English for nine years till now. |
| language | 1 | 1 | bound | — | Allso cartoons when i was younger. |
| language | 2 | 1 | bound | — | I want to study abroad when i finish highschool, so i’ll defenetly need  |

### G-06

_No binding diagnostics captured (assessment assembled or no payload)._

### G-07

Attempt 1: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 3 | 1 | bound | — | the appearance of the person is more important than the person itself. |
| content | 2 | 1 | bound | — | the clothes’ price is extremely high and people, who can’t afford it, sh |
| content | 4 | 1 | bound | — | In my opinion, the fashion industry doesn’t has a bad influence on peopl |
| communicative_achievement | 1 | 1 | bound | — | Some people claim that the fashion industry has a bad effect on people’s |
| communicative_achievement | 4 | 1 | bound | — | In my opinion, the fashion industry doesn’t has a bad influence on peopl |
| organisation | 0 | 1 | bound | — | In today’s world, the fashion industry has a strong importance in people |
| organisation | 4 | 1 | bound | — | In my opinion, the fashion industry doesn’t has a bad influence on peopl |
| language | 4 | 1 | bound | — | the fashion industry doesn’t has a bad influence on people’s lives. |
| language | 3 | 1 | bound | — | the fashion industry guide the people to be in a good appearance |

Attempt 2: first_failure=quote_not_found (language)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | the appearance of the person is more important than the person itself. |
| content | 1 | 1 | bound | — | the clothes’ price is extremely high and people, who can’t afford it, sh |
| content | 1 | 1 | bound | — | In my opinion, the fashion industry doesn’t has a bad influence on peopl |
| communicative_achievement | 1 | 1 | bound | — | Some people claim that the fashion industry has a bad effect on people’s |
| communicative_achievement | 1 | 1 | bound | — | In my opinion, the fashion industry doesn’t has a bad influence on peopl |
| organisation | 1 | 1 | bound | — | In today’s world, the fashion industry has a strong importance in people |
| organisation | 1 | 1 | bound | — | Some people claim that the fashion industry has a bad effect on people’s |
| language | 1 | 1 | bound | — | the fashion industry doesn’t has a bad influence on people’s lives. |
| language | 1 | 0 | failed | quote_not_found | In the other hand, the fashion industry guide the people to be in a good |

Attempt 3: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | the appearance of the person is more important than the person itself. |
| content | 1 | 1 | bound | — | the clothes’ price is extremely high and people, who can’t afford it, sh |
| content | 1 | 1 | bound | — | the fashion industry doesn’t has a bad influence on people’s lives. |
| communicative_achievement | 0 | 1 | bound | — | In today’s world, the fashion industry has a strong importance in people |
| communicative_achievement | 1 | 1 | bound | — | In my opinion, the fashion industry doesn’t has a bad influence on peopl |
| organisation | 1 | 1 | bound | — | Furthermore, the clothes’ price is extremely high and people, who can’t  |
| organisation | 1 | 1 | bound | — | In the other hand, the fashion industry guide the people to be in a good |
| language | 1 | 1 | bound | — | the fashion industry doesn’t has a bad influence on people’s lives. |
| language | 1 | 1 | bound | — | In the other hand, the fashion industry guide the people to be in a good |

### G-08

Attempt 1: first_failure=quote_not_found (content)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 3 | 1 | bound | — | we shouldn’t judge people for its appearance, because that is not import |
| content | 2 | 0 | failed | quote_not_found | the industry can increase the price of clothes, forcing people who don’t |
| content | 4 | 1 | bound | — | In my opinion, we can’t let the fashion industry decide what we must or  |
| communicative_achievement | 4 | 1 | bound | — | In my opinion, we can’t let the fashion industry decide what we must or  |
| organisation | 0 | 1 | bound | — | Fashion industry is very a discussed subject nowadays: they create and d |
| organisation | 2 | 1 | bound | — | On the other hand, the fashion industry in some people opinion, controls |
| language | 4 | 1 | bound | — | we must or musn’t wear |
| language | 2 | 1 | bound | — | pay a large amount of money to keep “beautiful” |

Attempt 2: first_failure=quote_not_found (content)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | we shouldn’t judge people for its appearance, because that is not import |
| content | 1 | 0 | failed | quote_not_found | the industry can increase the price of clothes, forcing people who don’t |
| content | 1 | 1 | bound | — | In my opinion, we can’t let the fashion industry decide what we must or  |
| communicative_achievement | 1 | 1 | bound | — | In my opinion, we can’t let the fashion industry decide what we must or  |
| organisation | 1 | 1 | bound | — | Fashion industry is very a discussed subject nowadays: they create and d |
| organisation | 1 | 1 | bound | — | There are many people who claim that the fashion industry is important a |
| organisation | 1 | 1 | bound | — | On the other hand, the fashion industry in some people opinion, controls |
| organisation | 1 | 1 | bound | — | In my opinion, we can’t let the fashion industry decide what we must or  |
| language | 1 | 1 | bound | — | pay a large amount of money to keep “beautiful” |
| language | 1 | 1 | bound | — | we must or musn’t wear |

Attempt 3: first_failure=quote_not_found (content)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 3 | 1 | bound | — | We shouldn’t judge people for its appearance, because that is not import |
| content | 2 | 0 | failed | quote_not_found | the industry can increase the price of clothes, forcing people who don’t |
| content | 4 | 1 | bound | — | In my opinion, we can’t let the fashion industry decide what we must or  |
| communicative_achievement | 4 | 1 | bound | — | In my opinion, we can’t let the fashion industry decide what we must or  |
| organisation | 0 | 1 | bound | — | Fashion industry is very a discussed subject nowadays: they create and d |
| organisation | 1 | 1 | bound | — | There are many people who claim that the fashion industry is important a |
| organisation | 2 | 1 | bound | — | On the other hand, the fashion industry in some people opinion, controls |
| organisation | 4 | 1 | bound | — | In my opinion, we can’t let the fashion industry decide what we must or  |
| language | 5 | 1 | bound | — | We must wear whatever we like, want and feel confortable with. |
| language | 2 | 1 | bound | — | pay a large amount of money to keep “beautiful” |
| language | 4 | 1 | bound | — | musn’t |

### G-09

Attempt 1: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | people place too much importance on appearance and the material, world,  |
| content | 1 | 1 | bound | — | not only are the costs of fashion item unrealistically high, it is thoug |
| content | 1 | 1 | bound | — | the fashion industry is undeniably a source of profit and income. It hir |
| communicative_achievement | 0 | 1 | bound | — | The society we live today is characterised by technology in constant dev |
| communicative_achievement | 1 | 1 | bound | — | I do believe that the fashion industry, as it is today, has a harmful ef |
| organisation | 0 | 1 | bound | — | On one hand, the fashion industry is undeniably a source of profit and i |
| organisation | 0 | 1 | bound | — | Nevertheless, for those who are neither impressed nor motivated by numbe |
| organisation | 0 | 1 | bound | — | Moreover, not only are the costs of fashion item unrealistically high, i |
| language | 0 | 1 | bound | — | The society we live today is characterised by technology in constant dev |
| language | 1 | 1 | bound | — | It is stated that people place too much importance on appearance and the |

Attempt 2: first_failure=quote_not_found (communicative_achievement)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | people place too much importance on appearance and the material, world,  |
| content | 1 | 1 | bound | — | not only are the costs of fashion item unrealistically high, it is thoug |
| content | 1 | 1 | bound | — | the fashion industry is undeniably a source of profit and income. It hir |
| content | 1 | 1 | bound | — | I do believe that the fashion industry, as it is today, has a harmful ef |
| communicative_achievement | 1 | 0 | failed | quote_not_found | The society we live today is characterised by technology in constant dev |
| communicative_achievement | 1 | 1 | bound | — | On one hand, the fashion industry is undeniably a source of profit and i |
| communicative_achievement | 1 | 1 | bound | — | However, it has such a wide reach that, it put into a good use, it can s |
| organisation | 1 | 1 | bound | — | In this context, the fashion industry is becoming increasingly important |
| organisation | 1 | 1 | bound | — | On one hand, |
| organisation | 1 | 1 | bound | — | Nevertheless, |
| organisation | 1 | 1 | bound | — | Moreover, |
| organisation | 1 | 1 | bound | — | However, |
| organisation | 1 | 0 | failed | quote_not_found | Nevertheless, for those who are neither impressed nor motivated by numbe |
| language | 1 | 1 | bound | — | technology in constant development |
| language | 1 | 1 | bound | — | source of profit and income |
| language | 1 | 1 | bound | — | It hires millions of people all over the world and generates millions of |
| language | 1 | 1 | bound | — | it put into a good use |

Attempt 3: first_failure=quote_not_found (organisation)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | It is stated that people place too much importance on appearance and the |
| content | 2 | 1 | bound | — | Moreover, not only are the costs of fashion item unrealistically high, i |
| content | 3 | 1 | bound | — | I do believe that the fashion industry, as it is today, has a harmful ef |
| communicative_achievement | 3 | 1 | bound | — | I do believe that the fashion industry, as it is today, has a harmful ef |
| organisation | 1 | 1 | bound | — | On one hand, the fashion industry is undeniably a source of profit and i |
| organisation | 2 | 0 | failed | quote_not_found | Nevertheless, for those who are neither impressed nor motivated by numbe |
| organisation | 2 | 1 | bound | — | Moreover, not only are the costs of fashion item unrealistically high, i |
| language | 1 | 1 | bound | — | It hires millions of people all over the world and generates millions of |
| language | 1 | 1 | bound | — | It is stated that people place too much importance on appearance and the |

### G-10

Attempt 1: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 0 | 1 | bound | — | Technology in different subjects |
| content | 0 | 1 | bound | — | The majority of the people claimed that the best thing were computers an |
| content | 0 | 1 | bound | — | For instance, people were interested in Science mentioned these points:  |
| content | 0 | 1 | bound | — | Recommendations |
| content | 0 | 1 | bound | — | I would therefore recommend seeing this. On the other hand, if you are i |
| communicative_achievement | 0 | 1 | bound | — | This report is intended to inform how technology is used in common lesso |
| communicative_achievement | 0 | 1 | bound | — | I would therefore recommend seeing this. On the other hand, if you are i |
| organisation | 0 | 1 | bound | — | Use of Technology in education |
| organisation | 0 | 1 | bound | — | Introduction |
| organisation | 0 | 1 | bound | — | Technology in different subjects |
| organisation | 0 | 1 | bound | — | Recommendations |
| language | 0 | 1 | bound | — | I conducted a survey among teachers and students in order to find out wh |
| language | 0 | 1 | bound | — | They provide an oportunity to make the lessons more enjoyable |
| language | 0 | 1 | bound | — | For most of the people who I asked for their reply were really important |

Attempt 2: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 0 | 1 | bound | — | Technology in different subjects |
| content | 0 | 1 | bound | — | The majority of the people claimed that the best thing were computers an |
| content | 0 | 1 | bound | — | For instance, people were interested in Science mentioned these points: |
| content | 0 | 1 | bound | — | Recommendations |
| content | 0 | 1 | bound | — | I would therefore recommend seeing this. |
| communicative_achievement | 0 | 1 | bound | — | Introduction |
| communicative_achievement | 0 | 1 | bound | — | This report is intended to inform how technology is used in common lesso |
| communicative_achievement | 0 | 1 | bound | — | Recommendations |
| organisation | 0 | 1 | bound | — | Technology in different subjects |
| organisation | 0 | 1 | bound | — | Recommendations |
| language | 0 | 1 | bound | — | I conducted a survey among teachers and students in order to find out wh |
| language | 0 | 1 | bound | — | They provide an oportunity to make the lessons more enjoyable |

Attempt 3: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | This report is intended to inform how technology is used in common lesso |
| content | 2 | 1 | bound | — | The majority of the people claimed that the best thing were computers an |
| content | 3 | 1 | bound | — | For instance, people were interested in Science mentioned these points:  |
| content | 4 | 1 | bound | — | I would therefore recommend seeing this. On the other hand, if you are i |
| communicative_achievement | 1 | 1 | bound | — | This report is intended to inform how technology is used in common lesso |
| organisation | 1 | 1 | bound | — | Technology in different subjects |
| organisation | 2 | 1 | bound | — | Recommendations |
| language | 1 | 1 | bound | — | prefered |
| language | 2 | 1 | bound | — | oportunity |
| language | 3 | 1 | bound | — | were really important computers |

### G-11

_No binding diagnostics captured (assessment assembled or no payload)._

### G-12

_No binding diagnostics captured (assessment assembled or no payload)._


## Mismatch forensics

- **G-01 / content**: expected 4, actual 3 · origin=task_interpretation
  - why_not_higher: The response lacks detailed development and examples for each point, leaving the reader not fully informed.
  - why_not_lower: All mandatory content points are addressed, and the reader is on the whole informed, despite the lack of depth.
  - rules: C03, C14, C18
- **G-01 / organisation**: expected 3, actual 2 · origin=descriptor_application
  - why_not_higher: : The text lacks sustained text-level control and effective organisational patterns.
  - why_not_lower: The response has a recognisable structure and uses basic linking words, allowing the reader to follow the basic sequence.
  - rules: O01, O02, O14
- **G-01 / language**: expected 3, actual 2 · origin=descriptor_application
  - why_not_higher: The response lacks the range and control of vocabulary and grammar needed for Band 3, with frequent errors impacting communication.
  - why_not_lower: There is some range beyond Band 1, with attempts at less common lexis and some control over everyday vocabulary.
  - rules: L02, L03, L08
- **G-02 / communicative_achievement**: expected 3, actual 2 · origin=task_interpretation
  - why_not_higher: The response lacks a clear structure and consistent register, which affects the overall effectiveness of communication. The essay does not fully achieve the communicative purpose of presenting and justifying a personal viewpoint with clear reasoning.
  - why_not_lower: The response attempts to engage with the topic by providing a personal viewpoint on environmental issues. It includes a suggestion about adopting a tradition of not using cars one day a month.
  - rules: CA06, CA13, CA18
- **G-02 / organisation**: expected 3, actual 2 · origin=descriptor_application
  - why_not_higher: The essay lacks clear paragraphing and transitions between ideas, making it difficult for the reader to follow the argument. Each section should be clearly delineated with a topic sentence and supporting details, which is not consistently achieved.
  - why_not_lower: The response has some basic structure with an introduction and conclusion. There are attempts to connect ideas, such as transitioning from transport to rivers and seas.
  - rules: O02, O08, O16
- **G-02 / language**: expected 3, actual 2 · origin=descriptor_application
  - why_not_higher: There are frequent errors in grammar and vocabulary that affect clarity, such as 'too much cars' and 'atmospeer'. The range of vocabulary and grammar is limited, with noticeable errors that sometimes impede communication.
  - why_not_lower: The response uses everyday vocabulary to discuss environmental issues. There are attempts to use more complex structures, such as conditional sentences.
  - rules: L02, L03, L08
- **G-03 / communicative_achievement**: expected 5, actual 4 · origin=task_interpretation
  - why_not_higher: The response does not consistently use complex ideas or demonstrate flexibility in presenting the viewpoint.
  - why_not_lower: The response effectively uses the conventions of an essay to communicate straightforward ideas and holds the reader's attention.
  - rules: CA03, CA06, CA12, CA13
- **G-03 / language**: expected 5, actual 4 · origin=descriptor_application
  - why_not_higher: The response lacks full consistency and flexibility in the use of complex grammar and less common lexis.
  - why_not_lower: The response contains substantial Band 5 evidence but lacks full consistency, breadth or flexibility.
  - rules: L01, L02, L03, L16
- **G-05 / language**: expected 3, actual 2 · origin=unknown
  - why_not_higher: (raw model marks; assessment record failed validation)
  - why_not_lower: (raw model marks; assessment record failed validation)
  - rules: —
- **G-06 / organisation**: expected 4, actual 3 · origin=descriptor_application
  - why_not_higher: The response lacks the variety and flexibility of cohesive devices and organisational patterns required for Band 5.
  - why_not_lower: The text is generally coherent and organised, with a clear structure and use of linking words.
  - rules: O01, O03, O13
- **G-06 / language**: expected 3, actual 2 · origin=descriptor_application
  - why_not_higher: The response lacks the range and control of vocabulary and grammar required for Band 3, with frequent errors impacting communication.
  - why_not_lower: The response demonstrates some control of simple grammatical forms and appropriate use of everyday vocabulary, exceeding Band 1.
  - rules: L02, L03, L06, L08
- **G-07 / content**: expected 5, actual 3 · origin=unknown
  - why_not_higher: (raw model marks; assessment record failed validation)
  - why_not_lower: (raw model marks; assessment record failed validation)
  - rules: —
- **G-07 / communicative_achievement**: expected 2, actual 3 · origin=unknown
  - why_not_higher: (raw model marks; assessment record failed validation)
  - why_not_lower: (raw model marks; assessment record failed validation)
  - rules: —
- **G-08 / content**: expected 5, actual 3 · origin=unknown
  - why_not_higher: (raw model marks; assessment record failed validation)
  - why_not_lower: (raw model marks; assessment record failed validation)
  - rules: —
- **G-08 / organisation**: expected 4, actual 2 · origin=unknown
  - why_not_higher: (raw model marks; assessment record failed validation)
  - why_not_lower: (raw model marks; assessment record failed validation)
  - rules: —
- **G-09 / content**: expected 5, actual 4 · origin=unknown
  - why_not_higher: (raw model marks; assessment record failed validation)
  - why_not_lower: (raw model marks; assessment record failed validation)
  - rules: —
- **G-09 / communicative_achievement**: expected 5, actual 3 · origin=unknown
  - why_not_higher: (raw model marks; assessment record failed validation)
  - why_not_lower: (raw model marks; assessment record failed validation)
  - rules: —
- **G-09 / organisation**: expected 5, actual 3 · origin=unknown
  - why_not_higher: (raw model marks; assessment record failed validation)
  - why_not_lower: (raw model marks; assessment record failed validation)
  - rules: —
- **G-09 / language**: expected 5, actual 3 · origin=unknown
  - why_not_higher: (raw model marks; assessment record failed validation)
  - why_not_lower: (raw model marks; assessment record failed validation)
  - rules: —
- **G-11 / content**: expected 4, actual 3 · origin=task_interpretation
  - why_not_higher: The response does not fully develop the explanation of how music choices vary at different times, leaving the reader not fully informed about this aspect.
  - why_not_lower: The response addresses both mandatory content points, providing some personal insights into music listening habits and preferences, which keeps the reader on the whole informed.
  - rules: C03, C14, C18
- **G-11 / organisation**: expected 2, actual 3 · origin=boundary_decision
  - why_not_higher: The response does not demonstrate a variety of cohesive devices or organisational patterns to a generally good effect, which limits coherence.
  - why_not_lower: The text is generally coherent and organised, with a clear structure and basic linking words that allow the reader to follow the ideas.
  - rules: O01, O03, O13
- **G-12 / content**: expected 5, actual 4 · origin=task_interpretation
  - why_not_higher: The response lacks specific examples or details that would enrich the reader's understanding, limiting the depth of information provided.
  - why_not_lower: All mandatory content points are addressed, and the reader is informed about the course, albeit with limited detail.
  - rules: C01, C03, C13, C14
- **G-12 / organisation**: expected 4, actual 3 · origin=descriptor_application
  - why_not_higher: The response lacks a variety of cohesive devices and organisational patterns to achieve a higher level of coherence.
  - why_not_lower: The text is generally well organised and coherent, with a clear structure and use of linking words.
  - rules: O01, O03, O13
- **G-12 / language**: expected 3, actual 2 · origin=descriptor_application
  - why_not_higher: Frequent grammatical errors and inappropriate vocabulary choices limit the reliability and appropriacy of the language used.
  - why_not_lower: The response demonstrates some range beyond Band 1, with attempts at complex grammatical forms and appropriate everyday vocabulary.
  - rules: L02, L03, L04, L18

## R3

**OPEN** — Baseline 1 exact profiles 2/12. No prompt tuning applied after this run.
