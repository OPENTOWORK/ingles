# Writing v3 Calibration — rubric-and-fh03-2026-12-18

Generated: 2026-12-18T10:15:36.696Z

## Baseline model / config

- Engine: 3.0.0
- Model: gpt-4o-2024-08-06
- Temperature: 0
- Response format: json_schema

## Status: complete

## Expected vs actual matrix

| Case | Exp C | Act C | Exp CA | Act CA | Exp O | Act O | Exp L | Act L | Exp /20 | Act /20 | Profile | Validation |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| G-01 | 4 | 5 | 3 | 3 | 3 | 3 | 3 | 3 | 13 | 14 | no | failed |
| G-02 | 3 | 2 | 3 | 2 | 3 | 2 | 3 | 2 | 12 | 8 | no | passed |
| G-03 | 5 | 5 | 5 | 3 | 4 | 3 | 5 | 3 | 19 | 14 | no | failed |
| G-04 | 5 | 4 | 3 | 3 | 3 | 3 | 3 | 3 | 14 | 13 | no | failed |
| G-05 | 5 | 5 | 3 | 3 | 3 | 3 | 3 | 2 | 14 | 13 | no | failed |
| G-06 | 5 | 5 | 3 | 3 | 4 | 3 | 3 | 2 | 15 | 13 | no | passed |
| G-07 | 5 | 3 | 2 | 3 | 2 | 2 | 2 | 2 | 11 | 10 | no | passed |
| G-08 | 5 | 3 | 3 | 3 | 4 | 2 | 3 | 2 | 15 | 10 | no | passed |
| G-09 | 5 | 4 | 5 | 3 | 5 | 3 | 5 | 4 | 20 | 14 | no | failed |
| G-10 | 5 | 5 | 4 | 4 | 4 | 4 | 3 | 3 | 16 | 16 | yes | failed |
| G-11 | 4 | 3 | 3 | 3 | 2 | 3 | 2 | 2 | 11 | 11 | no | passed |
| G-12 | 5 | 4 | 3 | 3 | 4 | 3 | 3 | 2 | 15 | 12 | no | passed |

## Aggregate

- Exact profiles matched: 1 / 12
- Exact criterion marks matched: 22 / 48
- Content accuracy: 33.3%
- Communicative Achievement accuracy: 66.7%
- Organisation accuracy: 41.7%
- Language accuracy: 41.7%
- Mean abs deviation: C 0.83 · CA 0.50 · O 0.75 · L 0.67
- Same-total wrong-profile cases: G-11
- Validation failures: 6

## Quote-binding diagnostics

### G-01

Attempt 1: first_failure=quote_not_found (communicative_achievement)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | a huge damage to the environment brings a transport. |
| content | 1 | 1 | bound | — | our rivers and seas are in not less danger situation. |
| content | 1 | 1 | bound | — | every person can and must contribute to solving this important problem. |
| communicative_achievement | 1 | 0 | failed | quote_not_found | To begin with pollution and damage to the environment is the most seriou |
| communicative_achievement | 1 | 1 | bound | — | I’m inclined to believe that every person can and must contribute to sol |
| organisation | 1 | 1 | bound | — | First of all a huge damage to the environment brings a transport. |
| organisation | 1 | 1 | bound | — | In addition to this our rivers and seas are in not less danger situation |
| organisation | 1 | 1 | bound | — | Apart from this I’m inclined to believe that every person can and must c |
| language | 1 | 0 | failed | quote_not_found | pollution and damage to the environment. |
| language | 1 | 0 | failed | quote_not_found | People can’t imagine their living without cars. |
| language | 1 | 1 | bound | — | a transport |
| language | 1 | 1 | bound | — | in not less danger situation. |

Attempt 2: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | First of all a huge damage to the environment brings a transport. |
| content | 1 | 1 | bound | — | In addition to this our rivers and seas are in not less danger situation |
| content | 1 | 1 | bound | — | Apart from this I’m inclined to believe that every person can and must c |
| communicative_achievement | 1 | 1 | bound | — | To begin with pollution and damage to the environment is the most seriou |
| communicative_achievement | 1 | 1 | bound | — | Needless to say that use of environment friendly engines helps us to sav |
| organisation | 1 | 1 | bound | — | First of all a huge damage to the environment brings a transport. |
| organisation | 1 | 1 | bound | — | In addition to this our rivers and seas are in not less danger situation |
| organisation | 1 | 1 | bound | — | Apart from this I’m inclined to believe that every person can and must c |
| language | 1 | 1 | bound | — | First of all a huge damage to the environment brings a transport. |
| language | 1 | 1 | bound | — | It’s a fact of common knowledge that numerous factories and plants pour  |

Attempt 3: first_failure=quote_not_found (communicative_achievement)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | a huge damage to the environment brings a transport. |
| content | 1 | 1 | bound | — | our rivers and seas are in not less danger situation. |
| content | 1 | 1 | bound | — | every person can and must contribute to solving this important problem. |
| communicative_achievement | 0 | 0 | failed | quote_not_found | To begin with pollution and damage to the environment is the most seriou |
| communicative_achievement | 1 | 1 | bound | — | Needless to say that use of environment friendly engines helps us to sav |
| organisation | 1 | 1 | bound | — | First of all a huge damage to the environment brings a transport. |
| organisation | 1 | 1 | bound | — | In addition to this our rivers and seas are in not less danger situation |
| organisation | 1 | 1 | bound | — | Apart from this I’m inclined to believe that every person can and must c |
| language | 1 | 1 | bound | — | Needless to say that use of environment friendly engines helps us to sav |
| language | 1 | 1 | bound | — | a huge damage to the environment brings a transport. |
| language | 0 | 1 | bound | — | ecocatastrophe |

### G-02

_No binding diagnostics captured (assessment assembled or no payload)._

### G-03

Attempt 1: first_failure=quote_not_found (communicative_achievement)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | Investing on electrical transport would benefit the environment a lot. |
| content | 1 | 1 | bound | — | We also have to take care of our rivers and seas. |
| content | 1 | 1 | bound | — | But what about ourselves? We also can do a lot! |
| content | 1 | 1 | bound | — | Investing on electrical transport would benefit the environment a lot. |
| content | 1 | 1 | bound | — | It’s difficult to achieve this because petrol companies will fight again |
| communicative_achievement | 1 | 0 | failed | quote_not_found | If we surf the web looking for pollution and environmental catastrophes. |
| communicative_achievement | 1 | 1 | bound | — | Investing on electrical transport would benefit the environment a lot. |
| communicative_achievement | 1 | 1 | bound | — | It’s difficult to achieve this because petrol companies will fight again |
| organisation | 1 | 0 | failed | quote_not_found | If we surf the web... |
| organisation | 1 | 1 | bound | — | But what about ourselves? We also can do a lot! |
| language | 1 | 1 | bound | — | pollution |
| language | 1 | 1 | bound | — | environmental catastrophes |
| language | 1 | 1 | bound | — | electrical transport |
| language | 1 | 0 | failed | quote_not_found | If a country decided to live isolated from the rest of the world... |
| language | 1 | 0 | failed | quote_not_found | Investing on electrical transport... |

Attempt 2: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | Investing on electrical transport would benefit the environment a lot. |
| content | 1 | 1 | bound | — | We also have to take care of our rivers and seas. |
| content | 1 | 1 | bound | — | But what about ourselves? We also can do a lot! |
| communicative_achievement | 1 | 1 | bound | — | If we surf the web looking for pollution and environmental catastrophes, |
| communicative_achievement | 1 | 1 | bound | — | But what about ourselves? We also can do a lot! |
| organisation | 1 | 1 | bound | — | If we surf the web looking for pollution and environmental catastrophes, |
| organisation | 1 | 1 | bound | — | Investing on electrical transport would benefit the environment a lot. |
| language | 1 | 1 | bound | — | Investing on electrical transport would benefit the environment a lot. |
| language | 1 | 1 | bound | — | If, when possible, we bought larger packs of food, we would be producing |

Attempt 3: first_failure=quote_not_found (communicative_achievement)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | Investing on electrical transport would benefit the environment a lot. |
| content | 1 | 1 | bound | — | We also have to take care of our rivers and seas. |
| content | 1 | 1 | bound | — | But what about ourselves? We also can do a lot! |
| content | 1 | 1 | bound | — | It’s difficult to achieve this because petrol companies will fight again |
| communicative_achievement | 1 | 0 | failed | quote_not_found | If we surf the web looking for pollution and environmental catastrophes. |
| communicative_achievement | 1 | 1 | bound | — | Investing on electrical transport would benefit the environment a lot. |
| organisation | 1 | 1 | bound | — | But what about ourselves? |
| language | 1 | 0 | failed | quote_not_found | pollution and environmental catastrophes. |
| language | 1 | 0 | failed | quote_not_found | If a country decided to live isolated from the rest of the world... |
| language | 1 | 0 | failed | quote_not_found | Investing on electrical transport... |

### G-04

Attempt 1: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | the prince rejected it and decided to leave the palace instead. |
| content | 1 | 1 | bound | — | Surprisingly, it didn’t work that way for little Gautama who in the futu |
| content | 1 | 1 | bound | — | High recommended as something to read before going to bed! |
| communicative_achievement | 1 | 1 | bound | — | What would you do if you were born as a prince with all the exclusive fa |
| communicative_achievement | 1 | 1 | bound | — | High recommended as something to read before going to bed! |
| organisation | 1 | 1 | bound | — | In the book “Life of Buddha”, it is told that Gautama was born as a prin |
| organisation | 1 | 1 | bound | — | This book is suitable for you who like to read about someone’s autobiogr |
| language | 1 | 1 | bound | — | What would you do if you were born as a prince with all the exclusive fa |
| language | 1 | 1 | bound | — | High recommended as something to read before going to bed! |

Attempt 2: first_failure=quote_not_found (content)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | the prince rejected it and decided to leave the palace instead. |
| content | 1 | 0 | failed | quote_not_found | Surprisingly, it didn’t work that way for little Gautama. |
| content | 1 | 1 | bound | — | High recommended as something to read before going to bed! |
| communicative_achievement | 1 | 1 | bound | — | What would you do if you were born as a prince with all the exclusive fa |
| communicative_achievement | 1 | 1 | bound | — | High recommended as something to read before going to bed! |
| organisation | 1 | 0 | failed | quote_not_found | Surprisingly, it didn’t work that way for little Gautama. |
| organisation | 1 | 1 | bound | — | One day, the king asked him to get married but the prince rejected it an |
| language | 1 | 1 | bound | — | facilities |
| language | 1 | 1 | bound | — | spiritual journey |
| language | 1 | 1 | bound | — | self realization |
| language | 1 | 1 | bound | — | fasilities |
| language | 1 | 1 | bound | — | High recommended |

Attempt 3: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | the prince rejected it and decided to leave the palace instead. |
| content | 0 | 1 | bound | — | Surprisingly, it didn’t work that way for little Gautama who in the futu |
| content | 1 | 1 | bound | — | High recommended as something to read before going to bed! |
| communicative_achievement | 1 | 1 | bound | — | This book is suitable for you who like to read about someone’s autobiogr |
| organisation | 0 | 1 | bound | — | Surprisingly, it didn’t work that way for little Gautama who in the futu |
| organisation | 1 | 1 | bound | — | One day, the king asked him to get married but the prince rejected it an |
| language | 1 | 1 | bound | — | facilities |
| language | 1 | 1 | bound | — | spiritual journey |
| language | 1 | 1 | bound | — | self realization |

### G-05

Attempt 1: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | The most useful thing i have learned is surely speaking English. |
| content | 5 | 1 | bound | — | my teacher is awesome but strict, so i have to study constantly. |
| content | 6 | 1 | bound | — | But most of all, i learn English, watching movies, TV shows. |
| content | 11 | 1 | bound | — | English is the most spoken language across the world. |
| content | 15 | 1 | bound | — | I want to study abroad when i finish highschool, so i’ll defenetly need  |
| communicative_achievement | 0 | 1 | bound | — | The most useful thing I have ever learned |
| communicative_achievement | 1 | 1 | bound | — | The most useful thing i have learned is surely speaking English. |
| organisation | 2 | 1 | bound | — | I’ve been studing English for nine years till now. |
| organisation | 11 | 1 | bound | — | English is the most spoken language across the world. |
| language | 2 | 1 | bound | — | I’ve been studing English for nine years till now. |
| language | 7 | 1 | bound | — | Allso cartoons when i was younger. |
| language | 15 | 1 | bound | — | I want to study abroad when i finish highschool, so i’ll defenetly need  |

Attempt 2: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | The most useful thing i have learned is surely speaking English. |
| content | 6 | 1 | bound | — | my teacher is awesome but strict |
| content | 8 | 1 | bound | — | watching movies, TV shows |
| content | 14 | 1 | bound | — | English is the most spoken language across the world. |
| content | 18 | 1 | bound | — | I want to study abroad when i finish highschool, so i’ll defenetly need  |
| communicative_achievement | 0 | 1 | bound | — | The most useful thing I have ever learned |
| communicative_achievement | 1 | 1 | bound | — | The most useful thing i have learned is surely speaking English. |
| organisation | 5 | 1 | bound | — | Also, i learn English in school, my teacher is awesome but strict, so i  |
| organisation | 7 | 1 | bound | — | But most of all, i learn English, watching movies, TV shows. |
| language | 3 | 1 | bound | — | studing |
| language | 9 | 1 | bound | — | Allso |
| language | 19 | 1 | bound | — | defenetly |

Attempt 3: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | The most useful thing i have learned is surely speaking English. |
| content | 5 | 1 | bound | — | my teacher is awesome but strict, so i have to study constantly. |
| content | 6 | 1 | bound | — | But most of all, i learn English, watching movies, TV shows. |
| content | 11 | 1 | bound | — | English is the most spoken language across the world. |
| content | 16 | 1 | bound | — | I want to study abroad when i finish highschool, so i’ll defenetly need  |
| communicative_achievement | 0 | 1 | bound | — | The most useful thing I have ever learned |
| communicative_achievement | 1 | 1 | bound | — | The most useful thing i have learned is surely speaking English. |
| organisation | 3 | 1 | bound | — | I used to take regular classes in these language which i found very inte |
| organisation | 5 | 1 | bound | — | Also, i learn English in school, my teacher is awesome but strict, so i  |
| language | 2 | 1 | bound | — | I’ve been studing English for nine years till now. |
| language | 7 | 1 | bound | — | Allso cartoons when i was younger. |
| language | 16 | 1 | bound | — | i’ll defenetly need English. |

### G-06

_No binding diagnostics captured (assessment assembled or no payload)._

### G-07

_No binding diagnostics captured (assessment assembled or no payload)._

### G-08

_No binding diagnostics captured (assessment assembled or no payload)._

### G-09

Attempt 1: first_failure=quote_not_found (communicative_achievement)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 3 | 1 | bound | — | It is stated that people place too much importance on appearance and the |
| content | 4 | 1 | bound | — | Moreover, not only are the costs of fashion item unrealistically high, i |
| content | 5 | 1 | bound | — | I do believe that the fashion industry, as it is today, has a harmful ef |
| communicative_achievement | 0 | 0 | failed | quote_not_found | The society we live today is characterised by technology in constant dev |
| communicative_achievement | 5 | 1 | bound | — | I do believe that the fashion industry, as it is today, has a harmful ef |
| organisation | 1 | 1 | bound | — | On one hand, the fashion industry is undeniably a source of profit and i |
| organisation | 2 | 0 | failed | quote_not_found | Nevertheless, for those who are neither impressed nor motivated by numbe |
| organisation | 4 | 0 | failed | quote_not_found | Moreover, not only are the costs of fashion item unrealistically high... |
| organisation | 5 | 1 | bound | — | However, it has such a wide reach that, it put into a good use, it can s |
| language | 0 | 0 | failed | quote_not_found | The society we live today is characterised by technology in constant dev |
| language | 0 | 1 | bound | — | paramount role |
| language | 2 | 1 | bound | — | segregates |
| language | 5 | 1 | bound | — | detriment |
| language | 4 | 1 | bound | — | a money better spent |

Attempt 2: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 5 | 1 | bound | — | people place too much importance on appearance and the material, world,  |
| content | 6 | 1 | bound | — | not only are the costs of fashion item unrealistically high, it is thoug |
| content | 7 | 1 | bound | — | the fashion industry, as it is today, has a harmful effect, because it v |
| communicative_achievement | 0 | 1 | bound | — | The society we live today is characterised by technology in constant dev |
| communicative_achievement | 7 | 1 | bound | — | I do believe that the fashion industry, as it is today, has a harmful ef |
| organisation | 2 | 1 | bound | — | On one hand, the fashion industry is undeniably a source of profit and i |
| organisation | 4 | 1 | bound | — | Nevertheless, for those who are neither impressed nor motivated by numbe |
| organisation | 6 | 1 | bound | — | Moreover, not only are the costs of fashion item unrealistically high, i |
| language | 0 | 1 | bound | — | The society we live today is characterised by technology in constant dev |
| language | 2 | 1 | bound | — | On one hand, the fashion industry is undeniably a source of profit and i |
| language | 4 | 1 | bound | — | Nevertheless, for those who are neither impressed nor motivated by numbe |

Attempt 3: first_failure=quote_not_found (communicative_achievement)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 3 | 1 | bound | — | people place too much importance on appearance and the material, world,  |
| content | 3 | 1 | bound | — | not only are the costs of fashion item unrealistically high, it is thoug |
| content | 4 | 1 | bound | — | the fashion industry, as it is today, has a harmful effect, because it v |
| communicative_achievement | 0 | 0 | failed | quote_not_found | The society we live today is characterised by technology in constant dev |
| communicative_achievement | 4 | 1 | bound | — | I do believe that the fashion industry, as it is today, has a harmful ef |
| organisation | 1 | 1 | bound | — | On one hand, the fashion industry is undeniably a source of profit and i |
| organisation | 2 | 0 | failed | quote_not_found | Nevertheless, for those who are neither impressed nor motivated by numbe |
| language | 0 | 1 | bound | — | The society we live today is characterised by technology in constant dev |
| language | 4 | 1 | bound | — | it values a minority of people in detriment to the majority. |

### G-10

Attempt 1: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 2 | 1 | bound | — | Technology in different subjects |
| content | 3 | 1 | bound | — | The majority of the people claimed that the best thing were computers an |
| content | 7 | 1 | bound | — | For instance, people were interested in Science mentioned these points: |
| content | 10 | 1 | bound | — | Recommendations |
| content | 12 | 1 | bound | — | I would therefore recommend seeing this. |
| communicative_achievement | 1 | 1 | bound | — | This report is intended to inform how technology is used in common lesso |
| communicative_achievement | 1 | 1 | bound | — | I conducted a survey among teachers and students in order to find out wh |
| organisation | 1 | 1 | bound | — | Introduction |
| organisation | 2 | 1 | bound | — | Technology in different subjects |
| organisation | 10 | 1 | bound | — | Recommendations |
| language | 1 | 1 | bound | — | I conducted a survey among teachers and students in order to find out wh |
| language | 4 | 1 | bound | — | They provide an oportunity to make the lessons more enjoyable |
| language | 11 | 1 | bound | — | For most of the people who I asked for their reply were really important |

Attempt 2: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | This report is intended to inform how technology is used in common lesso |
| content | 2 | 1 | bound | — | The majority of the people claimed that the best thing were computers an |
| content | 3 | 1 | bound | — | For instance, people were interested in Science mentioned these points:  |
| content | 4 | 1 | bound | — | I would therefore recommend seeing this. On the other hand, if you are i |
| communicative_achievement | 1 | 1 | bound | — | This report is intended to inform how technology is used in common lesso |
| communicative_achievement | 4 | 1 | bound | — | I would therefore recommend seeing this. On the other hand, if you are i |
| organisation | 2 | 1 | bound | — | Technology in different subjects |
| organisation | 3 | 1 | bound | — | Recommendations |
| language | 1 | 1 | bound | — | I conducted a survey among teachers and students in order to find out wh |
| language | 4 | 1 | bound | — | For most of the people who I asked for their reply were really important |

Attempt 3: first_failure=none (—)

| Criterion | occ_idx | occurrences_found | status | reason | quote (trunc) |
| --- | ---: | ---: | --- | --- | --- |
| content | 1 | 1 | bound | — | The majority of the people claimed that the best thing were computers an |
| content | 2 | 1 | bound | — | For instance, people were interested in Science mentioned these points:  |
| content | 3 | 1 | bound | — | I would therefore recommend seeing this. On the other hand, if you are i |
| communicative_achievement | 0 | 1 | bound | — | This report is intended to inform how technology is used in common lesso |
| communicative_achievement | 1 | 1 | bound | — | Technology in different subjects |
| communicative_achievement | 2 | 1 | bound | — | Recommendations |
| organisation | 0 | 1 | bound | — | Introduction |
| organisation | 1 | 1 | bound | — | Technology in different subjects |
| organisation | 2 | 1 | bound | — | Recommendations |
| language | 0 | 1 | bound | — | I conducted a survey among teachers and students in order to find out wh |
| language | 1 | 1 | bound | — | They provide an oportunity to make the lessons more enjoyable |

### G-11

_No binding diagnostics captured (assessment assembled or no payload)._

### G-12

_No binding diagnostics captured (assessment assembled or no payload)._


## Mismatch forensics

- **G-01 / content**: expected 4, actual 5 · origin=unknown
  - why_not_higher: (raw model marks; assessment record failed validation)
  - why_not_lower: (raw model marks; assessment record failed validation)
  - rules: —
- **G-02 / content**: expected 3, actual 2 · origin=task_interpretation
  - why_not_higher: The response lacks sufficient development and justification of the points made about transport and water bodies, leaving the reader not fully informed.
  - why_not_lower: The response addresses all three mandatory content points, albeit with limited development.
  - rules: C02, C03, C04, C13, C14
- **G-02 / communicative_achievement**: expected 3, actual 2 · origin=task_interpretation
  - why_not_higher: The response lacks clarity and consistency in expressing complex ideas, such as the potential solutions to environmental problems.
  - why_not_lower: The response uses the conventions of an essay and attempts to communicate straightforward ideas about transport and environmental issues.
  - rules: CA03, CA06, CA12, CA13
- **G-02 / organisation**: expected 3, actual 2 · origin=descriptor_application
  - why_not_higher: The essay lacks clear transitions between sections and ideas, making it difficult for the reader to follow the argument.
  - why_not_lower: The response has a recognisable structure with an introduction and conclusion, and some basic linking words are used.
  - rules: O01, O03, O13, O14
- **G-02 / language**: expected 3, actual 2 · origin=descriptor_application
  - why_not_higher: The response lacks a range of complex grammatical forms and less common lexis, and there are noticeable errors.
  - why_not_lower: The response uses everyday vocabulary generally appropriately, and some simple grammatical forms are used with a good degree of control.
  - rules: L01, L02, L03, L04, L18
- **G-03 / communicative_achievement**: expected 5, actual 3 · origin=unknown
  - why_not_higher: (raw model marks; assessment record failed validation)
  - why_not_lower: (raw model marks; assessment record failed validation)
  - rules: —
- **G-03 / organisation**: expected 4, actual 3 · origin=unknown
  - why_not_higher: (raw model marks; assessment record failed validation)
  - why_not_lower: (raw model marks; assessment record failed validation)
  - rules: —
- **G-03 / language**: expected 5, actual 3 · origin=unknown
  - why_not_higher: (raw model marks; assessment record failed validation)
  - why_not_lower: (raw model marks; assessment record failed validation)
  - rules: —
- **G-04 / content**: expected 5, actual 4 · origin=unknown
  - why_not_higher: (raw model marks; assessment record failed validation)
  - why_not_lower: (raw model marks; assessment record failed validation)
  - rules: —
- **G-05 / language**: expected 3, actual 2 · origin=unknown
  - why_not_higher: (raw model marks; assessment record failed validation)
  - why_not_lower: (raw model marks; assessment record failed validation)
  - rules: —
- **G-06 / organisation**: expected 4, actual 3 · origin=descriptor_application
  - why_not_higher: The response lacks a variety of cohesive devices and organisational patterns needed for a higher band.
  - why_not_lower: The text is generally coherent and organised, with a clear structure and basic linking words.
  - rules: O01, O03, O13
- **G-06 / language**: expected 3, actual 2 · origin=descriptor_application
  - why_not_higher: The response lacks the range and control of vocabulary and grammar needed for a higher band, with frequent errors impacting communication.
  - why_not_lower: The response demonstrates some control of simple grammatical forms and appropriate everyday vocabulary, exceeding Band 1.
  - rules: L01, L03, L06, L08, L18
- **G-07 / content**: expected 5, actual 3 · origin=task_interpretation
  - why_not_higher: The response lacks specific examples or evidence to support the claims made, and the third point is not fully developed with a unique idea related to the topic.
  - why_not_lower: The response addresses all mandatory content points, providing a personal viewpoint and discussing the importance of appearance and the price of clothes, which keeps the reader on the whole informed.
  - rules: C03, C14, C18
- **G-07 / communicative_achievement**: expected 2, actual 3 · origin=boundary_decision
  - why_not_higher: The response does not effectively use the conventions of the essay genre to communicate complex ideas or hold the reader's attention with developed arguments.
  - why_not_lower: The response uses the conventions of the essay genre to communicate straightforward ideas and maintains an appropriate register.
  - rules: CA03, CA06, CA12
- **G-08 / content**: expected 5, actual 3 · origin=task_interpretation
  - why_not_higher: The response does not fully develop the discussion on whether people's appearance is important, and the candidate's own idea is not sufficiently elaborated to fully inform the reader.
  - why_not_lower: The response addresses all mandatory content points, and the reader is on the whole informed about the candidate's perspective on the fashion industry's impact.
  - rules: C03, C14, C18
- **G-08 / organisation**: expected 4, actual 2 · origin=descriptor_application
  - why_not_higher: The response lacks a variety of cohesive devices and organisational patterns, limiting its coherence and organisation.
  - why_not_lower: The response has a recognisable structure and uses basic linking words to connect ideas, allowing the reader to follow the text.
  - rules: O01, O02, O08
- **G-08 / language**: expected 3, actual 2 · origin=descriptor_application
  - why_not_higher: The response lacks a range of vocabulary and complex grammatical forms, and there are noticeable errors that affect control.
  - why_not_lower: The response uses everyday vocabulary generally appropriately and simple grammatical forms with a good degree of control, allowing meaning to be determined.
  - rules: L01, L03, L08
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
- **G-09 / language**: expected 5, actual 4 · origin=unknown
  - why_not_higher: (raw model marks; assessment record failed validation)
  - why_not_lower: (raw model marks; assessment record failed validation)
  - rules: —
- **G-11 / content**: expected 4, actual 3 · origin=task_interpretation
  - why_not_higher: The response does not fully develop how music is chosen at different times, lacking specific examples and contexts, which leaves the reader not fully informed.
  - why_not_lower: The response addresses both mandatory content points, providing some information about when and how the writer listens to music, which keeps the reader on the whole informed.
  - rules: C03, C14, C18
- **G-11 / organisation**: expected 2, actual 3 · origin=boundary_decision
  - why_not_higher: The response lacks a variety of cohesive devices and organisational patterns that would provide a more sophisticated structure.
  - why_not_lower: The text is coherent and generally well organised, with a clear structure and use of basic linking words.
  - rules: O01, O03, O13
- **G-12 / content**: expected 5, actual 4 · origin=task_interpretation
  - why_not_higher: The response lacks depth in explaining why the classes were 'funny' and why the theater play was 'fantastic', leaving the reader not fully informed about these aspects.
  - why_not_lower: The response addresses all mandatory content points, providing some details about the classes, the most interesting thing learned, and a recommendation.
  - rules: C03, C12, C14
- **G-12 / organisation**: expected 4, actual 3 · origin=descriptor_application
  - why_not_higher: The response lacks more sophisticated cohesive devices and organisational patterns that would enhance coherence.
  - why_not_lower: The text is generally well organised and coherent, with a clear structure and use of linking words.
  - rules: O03, O13
- **G-12 / language**: expected 3, actual 2 · origin=descriptor_application
  - why_not_higher: Frequent grammatical errors and inappropriate vocabulary choices affect the reliability of the language used.
  - why_not_lower: The response demonstrates some range beyond Band 1, with attempts at complex grammatical forms and appropriate everyday vocabulary.
  - rules: L02, L04, L08

## R3

**OPEN** — Baseline 1 exact profiles 1/12. No prompt tuning applied after this run.
