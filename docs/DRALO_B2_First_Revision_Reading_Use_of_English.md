# DRALO B2 First — Revisión de Reading & Use of English

Documento para decidir en equipo. Nada de lo que sigue está publicado y el lote de explicaciones no se ha ejecutado.

La comparación de lectura se hizo el 17 de diciembre de 2026 contra la base de producción, sin modificarla. Los 140 textos de las partes 1 a 7 y todas sus claves coinciden con la captura del 14 de diciembre de 2026. Donde este documento cita un ejercicio, la cita es el texto que ve el alumno hoy.

## Contenido

1. Parte 5: preguntas que desaparecían y opciones cortadas.
2. Partes 1 a 4: 352 explicaciones nuevas, ocho correcciones y el anexo de las 83.
3. Partes 5 a 7: decisiones de pregunta, clave y frases de repuesto.
4. Tabla breve para marcar en la reunión.

## 1. Parte 5 — preguntas y opciones

### Qué fallaba

El mismo lector sirve para Exam Practice y para el examen completo. Solo reconocía una opción A–D si iba después de un punto o de un salto de línea. Si la opción anterior terminaba sin punto y la siguiente empezaba tras un espacio, como en «to make B. to give», la pregunta entera desaparecía.

Además, el lector no distinguía mayúsculas. En «finished.» tomaba la última letra como si fuera la opción D. La opción C se quedaba en «finishe» y la D se mostraba como «D) D. …».

Desaparecían siete preguntas:

| Examen | Preguntas que no se mostraban |
|---|---|
| 14 | 32, 34 y 36 |
| 15 | 33 y 35 |
| 16 | 32 y 35 |

También se cortaba o se duplicaba la etiqueta, sin perder la pregunta, en el examen 5 pregunta 31, el examen 15 pregunta 34, el examen 16 pregunta 36 y el examen 18 preguntas 33 y 35.

### Qué se ha corregido

El cambio está en el código local, en `src/utils/b2ExamTextBlocks.js` y `src/utils/b2ExamPaperShared.js`. El lector acepta la etiqueta en mayúscula después de un espacio, después de un punto o pegada a la palabra anterior, y ya no trata la última letra de «finished.» como una opción. Si la base trae las cuatro frases completas, solo se usan para reparar un corte o una etiqueta duplicada. Si el enunciado publicado dice otra cosa, se mantiene el enunciado.

Estas son las siete preguntas recuperadas, ya con las cuatro opciones completas:

#### Examen 14, pregunta 32

| | |
|---|---|
| Pregunta | Why does the writer mention aluminium in the second paragraph? |
| Opciones | A. to show that some recycled products are too expensive to make<br>B. to give an example of a material for which recycling can bring clear benefits<br>C. to explain why metal is easier to collect than glass or paper<br>D. to suggest that energy savings from recycling are often exaggerated |

#### Examen 14, pregunta 34

| | |
|---|---|
| Pregunta | Why does the writer discuss buyers and the price of new plastic in the fourth paragraph? |
| Opciones | A. to argue that local councils should stop collecting plastic separately<br>B. to show that recycling systems are affected by economic conditions as well as public effort<br>C. to prove that manufacturers are unwilling to improve product quality<br>D. to explain why recycled plastic is always inferior to new plastic |

#### Examen 14, pregunta 36

| | |
|---|---|
| Pregunta | In the final paragraph, what is the purpose of comparing recycling with seat belts? |
| Opciones | A. to suggest that waste problems are mainly caused by careless consumers<br>B. to emphasise that recycling reduces damage without dealing with the root cause<br>C. to show that simple safety measures are often more effective than expensive reforms<br>D. to argue that governments should make recycling rules stricter for everyone |

#### Examen 15, pregunta 33

| | |
|---|---|
| Pregunta | Why does the writer mention airports, business parks and ports in the third paragraph? |
| Opciones | A. to show where driverless transport has already replaced ordinary vehicles completely<br>B. to illustrate the type of controlled settings that suit present-day experiments<br>C. to criticise companies for avoiding places where transport problems are most serious<br>D. to explain why passengers prefer short automated journeys to longer ones |

#### Examen 15, pregunta 35

| | |
|---|---|
| Pregunta | In the fifth paragraph, what does 'that sense' refer to? |
| Opciones | A. the belief that transport experts are expecting too much from the technology<br>B. the possibility that vehicles will still need checking when conditions are difficult<br>C. the claim that the term driverless transport creates confusion for the public<br>D. the idea that automation is more likely to alter jobs than remove people entirely |

#### Examen 16, pregunta 32

| | |
|---|---|
| Pregunta | Why does the writer mention music festivals and flight cancellations in the third paragraph? |
| Opciones | A. To show that hotels are often forced to react to events they cannot predict<br>B. To explain how software can respond to different factors when setting prices<br>C. To suggest that managers used to make poor decisions about room rates<br>D. To argue that travellers should book earlier to avoid sudden price increases |

#### Examen 16, pregunta 35

| | |
|---|---|
| Pregunta | In the sixth paragraph, what does 'this' refer to in the sentence 'Used carefully, this can make a stay smoother'? |
| Opciones | A. the growth in the number of connected devices in hotel rooms<br>B. the information hotels collect about their guests<br>C. the practice of remembering a guest's preferred type of room<br>D. the challenge of deciding what information should remain private |

### Pruebas pasadas

| Prueba | Resultado |
|---|---|
| Verificador del pack, Exam Practice y examen completo | 120 preguntas en cada flujo, cuatro opciones y la clave guardada |
| Tests que cargan estos módulos | 85 pruebas, todas en verde |

### Qué falta con una cuenta de alumno

Falta entrar con un alumno y comprobar la pantalla, no solo el texto. En los exámenes 14, 15 y 16 hay que responder las siete preguntas recuperadas y mirar tres cosas: que la corrección marca la clave, que se puede pasar a la pregunta siguiente y que se abre la explicación. En el examen 18 hay que leer enteras las opciones de las preguntas 33 y 35, que eran las que se cortaban.

## 2. Partes 1 a 4 — explicaciones

Hay 600 ítems con explicación preparada: 240 ya están en producción y coinciden con lo guardado, 352 faltan y 8 hay que corregir. De las 352, 269 salen de materiales ya revisados y 83 se escribieron nuevas contra el texto actual. Esas 83 están en el anexo y conviene leerlas antes de publicarlas.

Las 248 explicaciones que ya existen, incluidas las ocho que se quieren corregir, coinciden palabra por palabra con el texto de partida del lote. Los enunciados y las respuestas aceptadas tampoco han cambiado desde la captura. El lote preparado sigue siendo válido, pero no se ha ejecutado.

| Grupo | Número | Estado |
|---|---:|---|
| Ya en producción y sin cambio | 240 | Coinciden con la base |
| Altas de material ya revisado | 269 | Preparadas, sin publicar |
| Altas nuevas, en el anexo | 83 | Preparadas, pendientes de esta lectura |
| Correcciones | 8 | Preparadas, sin publicar |

### Las ocho correcciones

La primera ficha cambia la respuesta aceptada y la explicación. En las otras siete solo cambia la explicación.

#### Examen 20, parte 2, pregunta 14 — cambio de clave

| | |
|---|---|
| Frase con el hueco | Nobody claims the project can replace a proper public library, (14) ___ it does something different. |
| Respuestas aceptadas hoy | although<br>but<br>yet |
| Respuestas que pasarían a aceptarse | but<br>yet<br>Se retira «although». |
| What this tests, ahora | Contrast or concession |
| Why it’s correct, ahora | But and yet introduce a contrasting claim. Although also works if the second clause is read as a concession. |
| What this tests, propuesta | Contrast with but or yet |
| Why it’s correct, propuesta | Both but and yet link two contrasting points. The project is no substitute for a public library, and it serves a different purpose. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 1, parte 2, pregunta 9

| | |
|---|---|
| Frase con el hueco | I arrived expecting to find the town’s famous pie, but soon realised that the locals had very (9) ___ interest in such treats early in the morning. |
| Respuestas aceptadas hoy | little |
| What this tests, ahora | La explicación actual no usa ese encabezado. |
| Why it’s correct, ahora | The word "little" is the correct choice as it functions as an adjective to indicate a small amount or degree of interest, which aligns with the context of the locals showing minimal enthusiasm for the pie.  This usage effectively conveys the contrast between the speaker's expectations and the reality of the locals' preferences. |
| What this tests, propuesta | Quantifiers with uncountable nouns |
| Why it’s correct, propuesta | Little is used with uncountable nouns to mean not much. Very little interest indicates that the locals had almost no interest in these treats. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 1, parte 2, pregunta 14

| | |
|---|---|
| Frase con el hueco | People shared advice about how (14) ___ to store food or combine flavours, often revisiting the same stalls for guidance. |
| Respuestas aceptadas hoy | best |
| What this tests, ahora | La explicación actual no usa ese encabezado. |
| Why it’s correct, ahora | The word "best" fits grammatically and contextually in the sentence, as it serves as a superlative adjective that emphasizes the optimal methods for storing food or combining flavors.  This choice aligns with the overall theme of the passage, which highlights the importance of local knowledge and practices in food preparation. |
| What this tests, propuesta | The adverb best in an indirect question |
| Why it’s correct, propuesta | In how best to store food, best describes the most effective way to store it. It modifies the action rather than describing the food. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 1, parte 4, pregunta 25

| | |
|---|---|
| Frase 1 | If she had checked the weather forecast, she wouldn’t have been caught in the storm. |
| Palabra clave | HAD |
| Frase 2 | She ______ the weather forecast; that’s why she got caught in the storm. |
| Respuestas aceptadas hoy | had not checked |
| What this tests, ahora | La explicación actual no usa ese encabezado. |
| Why it’s correct, ahora | The correct answer, "had not checked," accurately reflects the conditional structure of the original sentence, indicating that the lack of action (checking the weather forecast) led to the consequence (getting caught in the storm).  This transformation maintains the past perfect tense and conveys the cause-and-effect relationship implied in the original statement. |
| What this tests, propuesta | Recasting a third conditional as a past fact |
| Why it’s correct, propuesta | Had not checked makes the implied past fact explicit. She failed to check the forecast before the storm, and that’s why connects that fact to the consequence. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 2, parte 4, pregunta 27

| | |
|---|---|
| Frase 1 | It was unnecessary for her to take a taxi, but she took one anyway. |
| Palabra clave | NEED |
| Frase 2 | She ______ a taxi, but she did. |
| Respuestas aceptadas hoy | did not need to take<br>need not have taken |
| What this tests, ahora | Unnecessary past actions |
| Why it’s correct, ahora | She took a taxi anyway. Need not have + past participle shows that taking it was unnecessary even though she did it. |
| What this tests, propuesta | Expressing lack of necessity in the past |
| Why it’s correct, propuesta | Did not need to take states that taking a taxi was unnecessary, and but she did confirms she took one. Need not have taken expresses both the action and its lack of necessity. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 3, parte 1, pregunta 3

| | |
|---|---|
| Frase con el hueco | Others are simply wary (3) ___ an audience they can no longer picture. |
| Opciones | A) with<br>B) of<br>C) from<br>D) against |
| Respuestas aceptadas hoy | B) of |
| What this tests, ahora | Verb patterns and complementation |
| Why it’s correct, ahora | Wary of introduces the audience that makes users cautious. |
| What this tests, propuesta | Adjective + dependent preposition |
| Why it’s correct, propuesta | Wary of means cautious about someone or something. Here, users are unsure who might be reading their posts. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 4, parte 3, pregunta 21

| | |
|---|---|
| Frase con el hueco | The shop is barely (21) ___ (PROFIT), and the (22) ___ (WEEK) order from the wholesaler now carries a minimum it can only just meet. |
| Palabra dada | PROFIT |
| Respuestas aceptadas hoy | profitable |
| What this tests, ahora | La explicación actual no usa ese encabezado. |
| Why it’s correct, ahora | The term "profitable" is the correct form derived from the root word "profit," which is necessary to convey the idea of generating financial gain.  In this context, the adjective "profitable" accurately describes the shop's financial situation, aligning with the grammatical requirement for an adjective to modify the noun "shop. |
| What this tests, propuesta | Noun to adjective with -able |
| Why it’s correct, propuesta | Add -able to profit to form profitable. The adjective describes the shop after is, and barely shows that the shop makes very little profit. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 5, parte 4, pregunta 28

| | |
|---|---|
| Frase 1 | The hotel arranged for a technician to repair the air-conditioning system yesterday. |
| Palabra clave | HAD |
| Frase 2 | The hotel ______ yesterday. |
| Respuestas aceptadas hoy | had its air-conditioning system repaired<br>had the air-conditioning system repaired |
| What this tests, ahora | Causative have |
| Why it’s correct, ahora | The hotel arranged for a technician to do the work. Had + its air-conditioning system + repaired shows that the hotel arranged the repair. |
| What this tests, propuesta | Causative have |
| Why it’s correct, propuesta | Had + object + past participle shows that the hotel arranged the repair. Both its air-conditioning system and the air-conditioning system identify what was repaired. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

En el examen 20, parte 2, pregunta 14, la frase es: «Nobody claims the project can replace a proper public library, (14) ___ it does something different.» Hoy se aceptan although, but y yet. La explicación actual dice que although también vale si la segunda parte se lee como una concesión. La propuesta deja solo but y yet, porque las dos unen un contraste: el proyecto no sustituye a una biblioteca pública y sirve para otra cosa.

### Anexo. 83 explicaciones nuevas

Cada ficha es una explicación que todavía no está en producción. «What this tests» y «Why it’s correct» son los dos textos que vería el alumno, sin los títulos: la pantalla pone esos títulos sola.

Total en este anexo: 83.

### Examen 4

#### Examen 4, parte 4, pregunta 28

| | |
|---|---|
| Frase 1 | Please do not tell anyone about this yet. |
| Palabra clave | RATHER |
| Frase 2 | I ______ tell anyone about this yet. |
| Respuestas aceptadas | would rather you did not |
| What this tests | Would rather + subject + past simple |
| Why it’s correct | Would rather you did not tell expresses the speaker’s preference about what the other person does now. The past form did marks the preference, even though the request concerns what happens next. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

### Examen 5

#### Examen 5, parte 1, pregunta 1

| | |
|---|---|
| Frase con el hueco | Recent advances in technology have allowed researchers to (1) ___ out surveys in parts of the sea once thought unreachable, uncovering secrets that have long (2) ___ hidden from human eyes. |
| Opciones | A) carry<br>B) bring<br>C) take<br>D) make |
| Respuestas aceptadas | A) carry |
| What this tests | Phrasal verb carry out |
| Why it’s correct | Carry out surveys means conduct them. Here, new technology has allowed researchers to carry out surveys in previously inaccessible areas. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 5, parte 1, pregunta 3

| | |
|---|---|
| Frase con el hueco | One of the most astonishing discoveries is the existence of vibrant ecosystems on the ocean floor that have (3) ___ to survive in total darkness. |
| Opciones | A) achieved<br>B) succeeded<br>C) accomplished<br>D) managed |
| Respuestas aceptadas | D) managed |
| What this tests | Manage + to-infinitive |
| Why it’s correct | Have managed to survive means the ecosystems have succeeded in surviving despite the difficult conditions. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 5, parte 1, pregunta 6

| | |
|---|---|
| Frase con el hueco | However, remotely operated vehicles and submersibles now gather data and samples that (6) ___ to groundbreaking studies. |
| Opciones | A) contribute<br>B) assist<br>C) support<br>D) promote |
| Respuestas aceptadas | A) contribute |
| What this tests | Verb + dependent preposition |
| Why it’s correct | Contribute to means help produce or advance something. The data and samples support the studies. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 5, parte 2, pregunta 14

| | |
|---|---|
| Frase con el hueco | (14) ___ tempting it may be to check your phone in bed, screens are best avoided in the hour before sleep, (15) ___ of the blue light they emit. |
| Respuestas aceptadas | however |
| What this tests | However + adjective |
| Why it’s correct | However tempting it may be means no matter how tempting it is. It introduces a concession before the advice to avoid screens. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 5, parte 2, pregunta 15

| | |
|---|---|
| Frase con el hueco | (14) ___ tempting it may be to check your phone in bed, screens are best avoided in the hour before sleep, (15) ___ of the blue light they emit. |
| Respuestas aceptadas | because |
| What this tests | Cause with because of |
| Why it’s correct | Because of introduces a noun phrase giving the reason. Here, that reason is the blue light the screens emit. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 5, parte 3, pregunta 17

| | |
|---|---|
| Frase con el hueco | With the rise of technology, young entrepreneurs now operate in an increasingly (17) ___ (COMPETE) market when starting their own businesses. |
| Palabra dada | COMPETE |
| Respuestas aceptadas | competitive |
| What this tests | Verb to adjective with -itive |
| Why it’s correct | Competitive describes the market, where entrepreneurs compete with one another. It fits after increasingly and before market. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 5, parte 3, pregunta 21

| | |
|---|---|
| Frase con el hueco | Although running a business can be extremely (21) ___ (STRESS), their persistence and (22) ___ (DETERMINE) often lead them to overcome obstacles and succeed in their ventures. |
| Palabra dada | STRESS |
| Respuestas aceptadas | stressful |
| What this tests | Noun to adjective with -ful |
| Why it’s correct | Stressful describes something that causes stress. Here it describes running a business, and extremely modifies the adjective. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

### Examen 6

#### Examen 6, parte 1, pregunta 2

| | |
|---|---|
| Frase con el hueco | People often start by getting rid of broken items or clothes they are (2) ___ up with wearing. |
| Opciones | A) fed<br>B) tired<br>C) bored<br>D) sick |
| Respuestas aceptadas | A) fed |
| What this tests | Fixed expression fed up with |
| Why it’s correct | Fed up with wearing means tired of wearing the same clothes. With is followed by the -ing form. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 6, parte 2, pregunta 10

| | |
|---|---|
| Frase con el hueco | Many now organise events that encourage readers to meet others (10) ___ tastes are similar to their own. |
| Respuestas aceptadas | whose |
| What this tests | Possessive relative clause |
| Why it’s correct | Whose links tastes to others. It introduces the people who share similar reading tastes. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 6, parte 2, pregunta 11

| | |
|---|---|
| Frase con el hueco | It is easier than ever to carry a book, and (11) ___ is now common for busy adults to read on trains instead of scrolling. |
| Respuestas aceptadas | it |
| What this tests | Anticipatory it |
| Why it’s correct | It is common for busy adults to read introduces the judgement with it. The following for + person + to-infinitive gives the activity that is common. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 6, parte 3, pregunta 24

| | |
|---|---|
| Frase con el hueco | Even bad weather rarely causes (23) ___ (DISAPPOINT), and the shared excitement can create lasting (24) ___ (ENJOY) for visitors. |
| Palabra dada | ENJOY |
| Respuestas aceptadas | enjoyment |
| What this tests | Verb to noun with -ment |
| Why it’s correct | Enjoyment is the pleasure visitors get from the festival. Lasting describes that pleasure, so the gap needs a noun. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 6, parte 4, pregunta 30

| | |
|---|---|
| Frase 1 | The audience could not hear him because he played too quietly. |
| Palabra clave | ENOUGH |
| Frase 2 | He ______ for the audience to hear him. |
| Respuestas aceptadas | did not play loudly enough |
| What this tests | Adverb + enough |
| Why it’s correct | Did not play loudly enough means he played too quietly for the audience to hear. Enough follows the adverb loudly. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

### Examen 7

#### Examen 7, parte 1, pregunta 1

| | |
|---|---|
| Frase con el hueco | Yet both have (0) ___ popular enough to appear regularly on social media, where short videos can quickly (1) ___ interest. |
| Opciones | A) attract<br>B) receive<br>C) collect<br>D) obtain |
| Respuestas aceptadas | A) attract |
| What this tests | Collocation attract interest |
| Why it’s correct | Attract interest means make people curious or keen to find out more. The short videos can draw attention to the sports. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 7, parte 1, pregunta 2

| | |
|---|---|
| Frase con el hueco | One reason is that people are always looking for fresh experiences, especially if they can (2) ___ them with friends online. |
| Opciones | A) post<br>B) send<br>C) pass<br>D) share |
| Respuestas aceptadas | D) share |
| What this tests | Share something with someone |
| Why it’s correct | Share them with friends means let friends see or take part in the experiences. Them refers to fresh experiences. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 7, parte 1, pregunta 3

| | |
|---|---|
| Frase con el hueco | Another factor is that many unusual sports are easier to try than their strange names (3) ___. |
| Opciones | A) tell<br>B) speak<br>C) suggest<br>D) talk |
| Respuestas aceptadas | C) suggest |
| What this tests | Suggest meaning give an impression |
| Why it’s correct | The names suggest the sports are difficult. The passage says they are easier to try than that impression would lead you to expect. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 7, parte 1, pregunta 5

| | |
|---|---|
| Frase con el hueco | Supporters say unusual sports also give beginners a sense of (5) ___ , because newcomers and experts mix more easily than in traditional games. |
| Opciones | A) owning<br>B) belonging<br>C) joining<br>D) fitting |
| Respuestas aceptadas | B) belonging |
| What this tests | Collocation a sense of belonging |
| Why it’s correct | A sense of belonging is the feeling that you are part of a group. It fits the way newcomers and experts mix. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 7, parte 1, pregunta 7

| | |
|---|---|
| Frase con el hueco | Still, their recent success shows that people are open (7) ___ trying something different, provided it is safe, social and fun. |
| Opciones | A) for<br>B) with<br>C) to<br>D) by |
| Respuestas aceptadas | C) to |
| What this tests | Adjective + dependent preposition |
| Why it’s correct | Open to trying means willing to consider trying something. To is a preposition here and is followed by the -ing form. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 7, parte 1, pregunta 8

| | |
|---|---|
| Frase con el hueco | What once looked ridiculous may soon be a familiar (8) ___ at local sports centres. |
| Opciones | A) sight<br>B) scene<br>C) view<br>D) vision |
| Respuestas aceptadas | A) sight |
| What this tests | Collocation a familiar sight |
| Why it’s correct | A familiar sight is something people often see. The writer suggests these sports could become common at local sports centres. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 7, parte 3, pregunta 17

| | |
|---|---|
| Frase con el hueco | His first feeling was one of (17) ___ (NERVOUS), especially on the journey to work, when he could not check messages every few minutes. |
| Palabra dada | NERVOUS |
| Respuestas aceptadas | nervousness |
| What this tests | Adjective to noun with -ness |
| Why it’s correct | Add -ness to nervous to form the noun nervousness. One of nervousness describes his feeling when he could no longer check messages. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 7, parte 3, pregunta 19

| | |
|---|---|
| Frase con el hueco | There were, of course, some (19) ___ (PRACTICE) difficulties. |
| Palabra dada | PRACTICE |
| Respuestas aceptadas | practical |
| What this tests | Adjective formation from PRACTICE |
| Why it’s correct | Practical describes the difficulties as problems with everyday arrangements. The gap needs an adjective before difficulties. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 7, parte 3, pregunta 20

| | |
|---|---|
| Frase con el hueco | He got lost twice because he had no maps, and making plans with friends required careful (20) ___ (ORGANISE) in advance. |
| Palabra dada | ORGANISE |
| Respuestas aceptadas | organisation |
| What this tests | Verb to noun with -ation |
| Why it’s correct | Organisation means planning and arranging things. Careful modifies the noun organisation, which refers to making plans without the phone. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 7, parte 3, pregunta 22

| | |
|---|---|
| Frase con el hueco | Without his phone, he became less (22) ___ (DISTRACT) and far more aware of how often people turn to screens out of habit rather than need. |
| Palabra dada | DISTRACT |
| Respuestas aceptadas | distracted |
| What this tests | Verb to participial adjective |
| Why it’s correct | Distracted describes having your attention drawn away. He became less distracted and noticed more once he stopped using his phone. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 7, parte 3, pregunta 23

| | |
|---|---|
| Frase con el hueco | By the end of the week, he had developed a greater (23) ___ (APPRECIATE) of quiet moments and felt more (24) ___ (STRONG) than ever that occasional disconnection was good for him. |
| Palabra dada | APPRECIATE |
| Respuestas aceptadas | appreciation |
| What this tests | Verb to noun with -ation |
| Why it’s correct | Appreciation is the noun from appreciate. A greater appreciation of quiet moments means he valued them more. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 7, parte 4, pregunta 27

| | |
|---|---|
| Frase 1 | Using a reusable cup is cheaper than buying a new plastic one every day. |
| Palabra clave | AS |
| Frase 2 | Buying a new plastic cup every day ______ using a reusable one. |
| Respuestas aceptadas | is not as cheap as |
| What this tests | Reversing a comparison with not as … as |
| Why it’s correct | The reusable cup is cheaper. With the new plastic cup as the subject, is not as cheap as preserves the same comparison. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 7, parte 4, pregunta 28

| | |
|---|---|
| Frase 1 | I only understood how serious plastic pollution was after I watched the documentary. |
| Palabra clave | UNTIL |
| Frase 2 | It ______ the documentary that I understood how serious plastic pollution was. |
| Respuestas aceptadas | was not until I watched |
| What this tests | Emphasis with it was not until … that |
| Why it’s correct | It was not until I watched the documentary makes watching it the point when the speaker came to understand the problem. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 7, parte 4, pregunta 29

| | |
|---|---|
| Frase 1 | You should avoid buying fruit wrapped in unnecessary plastic. |
| Palabra clave | BETTER |
| Frase 2 | You ______ fruit wrapped in unnecessary plastic. |
| Respuestas aceptadas | had better avoid buying |
| What this tests | Advice with had better |
| Why it’s correct | Had better gives strong advice and takes the bare infinitive avoid. Avoid is followed by the -ing form buying. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

### Examen 8

#### Examen 8, parte 1, pregunta 2

| | |
|---|---|
| Frase con el hueco | It is also worth keeping an eye out (2) ___ special offers, although you should only buy extra items if you know you will use them. |
| Opciones | A) at<br>B) on<br>C) for<br>D) to |
| Respuestas aceptadas | C) for |
| What this tests | Fixed expression keep an eye out for |
| Why it’s correct | Keep an eye out for means watch for something you may come across. The shopper is looking for special offers. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 1, pregunta 3

| | |
|---|---|
| Frase con el hueco | Another way to save money is to base meals (3) ___ simple ingredients such as rice, beans and seasonal vegetables. |
| Opciones | A) on<br>B) by<br>C) with<br>D) from |
| Respuestas aceptadas | A) on |
| What this tests | Base something on something |
| Why it’s correct | Base meals on simple ingredients means use those ingredients as the starting point for the meals. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 1, pregunta 5

| | |
|---|---|
| Frase con el hueco | Cooking at home may take more time, but it usually works (5) ___ far less expensive than buying prepared meals. |
| Opciones | A) off<br>B) out<br>C) over<br>D) up |
| Respuestas aceptadas | B) out |
| What this tests | Phrasal verb work out |
| Why it’s correct | Works out less expensive means comes to a lower total cost. The sentence compares home cooking with buying prepared meals. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 1, pregunta 6

| | |
|---|---|
| Frase con el hueco | In the long (6) ___, this can reduce waste as well as cost. |
| Opciones | A) run<br>B) length<br>C) distance<br>D) period |
| Respuestas aceptadas | A) run |
| What this tests | Fixed expression in the long run |
| Why it’s correct | In the long run means over a long period. It places the reduction in waste and cost beyond the immediate shopping trip. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 1, pregunta 7

| | |
|---|---|
| Frase con el hueco | It is more a (7) ___ of making sensible choices and getting the most out (8) ___ the food you buy. |
| Opciones | A) fact<br>B) point<br>C) matter<br>D) case |
| Respuestas aceptadas | C) matter |
| What this tests | Fixed expression a matter of |
| Why it’s correct | A matter of making sensible choices means something that depends on making those choices. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 1, pregunta 8

| | |
|---|---|
| Frase con el hueco | It is more a (7) ___ of making sensible choices and getting the most out (8) ___ the food you buy. |
| Opciones | A) from<br>B) with<br>C) over<br>D) of |
| Respuestas aceptadas | D) of |
| What this tests | Fixed expression get the most out of |
| Why it’s correct | Get the most out of the food means make the best use of what you buy. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 2, pregunta 10

| | |
|---|---|
| Frase con el hueco | At the same time, however, residents sometimes find that their town no longer belongs (10) ___ them in the same way. |
| Respuestas aceptadas | to |
| What this tests | Verb + dependent preposition |
| Why it’s correct | Belong to introduces the people who feel a sense of ownership over the town. Them refers to the residents. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 2, pregunta 11

| | |
|---|---|
| Frase con el hueco | Prices can rise so quickly (11) ___ younger families are forced to move away. |
| Respuestas aceptadas | that |
| What this tests | Result with so … that |
| Why it’s correct | So quickly describes the speed of the rise. That introduces the result, which is that younger families have to move away. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 2, pregunta 13

| | |
|---|---|
| Frase con el hueco | If they are listened (13) ___, they are more likely to support new projects. |
| Respuestas aceptadas | to |
| What this tests | Prepositional verb in the passive |
| Why it’s correct | Listen to takes the preposition to. In the passive are listened to, the people receiving attention become the subject and to stays after listened. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 2, pregunta 14

| | |
|---|---|
| Frase con el hueco | Visitors also have a role to play: they should respect local customs and remember that they are guests rather (14) ___ owners. |
| Respuestas aceptadas | than |
| What this tests | Contrast with rather than |
| Why it’s correct | Rather than contrasts the visitor’s role as a guest with the idea of behaving like an owner. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 2, pregunta 15

| | |
|---|---|
| Frase con el hueco | Communities are far more likely to welcome tourism when they feel (15) ___ control of it, instead of being shaped (16) ___ it. |
| Respuestas aceptadas | in |
| What this tests | Fixed phrase in control of |
| Why it’s correct | In control of it means able to direct or influence it. Here, it refers to tourism. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 2, pregunta 16

| | |
|---|---|
| Frase con el hueco | Communities are far more likely to welcome tourism when they feel (15) ___ control of it, instead of being shaped (16) ___ it. |
| Respuestas aceptadas | by |
| What this tests | Passive agent with by |
| Why it’s correct | By introduces what does the shaping. It refers back to tourism and contrasts with residents directing it themselves. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 3, pregunta 17

| | |
|---|---|
| Frase con el hueco | Music streaming has made this kind of connection easier, and many families are surprised by the (17) ___ (VARY) of songs they end up enjoying together. |
| Palabra dada | VARY |
| Respuestas aceptadas | variety |
| What this tests | Verb to noun with a spelling change |
| Why it’s correct | Variety is the noun from vary. The variety of songs is the range of different songs the families enjoy. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 3, pregunta 18

| | |
|---|---|
| Frase con el hueco | This exchange creates a sense of (18) ___ (CLOSE) that is hard to find in everyday conversation. |
| Palabra dada | CLOSE |
| Respuestas aceptadas | closeness |
| What this tests | Adjective to noun with -ness |
| Why it’s correct | Closeness is the noun from close. A sense of closeness refers to an emotional connection between people. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 3, pregunta 20

| | |
|---|---|
| Frase con el hueco | In community centres, mixed-age choirs are growing in (20) ___ (POPULAR), partly because rehearsals give people a regular reason to meet. |
| Palabra dada | POPULAR |
| Respuestas aceptadas | popularity |
| What this tests | Adjective to noun with -ity |
| Why it’s correct | Popularity is the noun from popular. Growing in popularity means the choirs are becoming more widely liked. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 3, pregunta 21

| | |
|---|---|
| Frase con el hueco | Members often say that the most (21) ___ (VALUE) part is not the performance itself but the chance to learn from one another. |
| Palabra dada | VALUE |
| Respuestas aceptadas | valuable |
| What this tests | Noun to adjective with -able |
| Why it’s correct | Valuable is the adjective from value. The most valuable part is the part members consider most worthwhile. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 3, pregunta 23

| | |
|---|---|
| Frase con el hueco | For older singers, music can bring back confidence and encourage active (23) ___ (INVOLVE) in local life. |
| Palabra dada | INVOLVE |
| Respuestas aceptadas | involvement |
| What this tests | Verb to noun with -ment |
| Why it’s correct | Involvement means participation. Active describes the involvement of older singers in local life. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 3, pregunta 24

| | |
|---|---|
| Frase con el hueco | In the end, a song's real power may lie in its (24) ___ (ABLE) to make strangers, and relatives, feel closer. |
| Palabra dada | ABLE |
| Respuestas aceptadas | ability |
| What this tests | Adjective to noun with -ity |
| Why it’s correct | Ability means the capacity to do something. Its ability to make people feel closer describes what the song can do. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 4, pregunta 25

| | |
|---|---|
| Frase 1 | People say that local craft clubs are becoming popular again with teenagers. |
| Palabra clave | SAID |
| Frase 2 | Local craft clubs ______ popular again with teenagers. |
| Respuestas aceptadas | are said to be becoming |
| What this tests | Reporting passive with a continuous infinitive |
| Why it’s correct | Are said reports what people say about the clubs. To be becoming keeps the ongoing change expressed by are becoming. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 4, pregunta 27

| | |
|---|---|
| Frase 1 | Tom had expected fewer people to read his blog about repairing old radios. |
| Palabra clave | THAN |
| Frase 2 | Tom's blog about repairing old radios attracted ______ he had expected. |
| Respuestas aceptadas | more readers than |
| What this tests | Comparative with more … than |
| Why it’s correct | Tom expected fewer people to read the blog. More readers than he had expected expresses the same difference with the actual readership first. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 4, pregunta 29

| | |
|---|---|
| Frase 1 | I only learnt to knit because my aunt showed me how to do it. |
| Palabra clave | TAUGHT |
| Frase 2 | I would not have learnt to knit if my aunt ______ how to do it. |
| Respuestas aceptadas | had not taught me |
| What this tests | Third conditional with the past perfect |
| Why it’s correct | Had not taught me describes the imagined past in which the aunt did not teach the speaker. Would not have learnt gives the imagined result. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

### Examen 9

#### Examen 9, parte 1, pregunta 3

| | |
|---|---|
| Frase con el hueco | Short videos can (3) ___ even simple recipes look exciting, and home cooks are quick to share tips for using basic ingredients well. |
| Opciones | A) make<br>B) let<br>C) have<br>D) get |
| Respuestas aceptadas | A) make |
| What this tests | Make + object + bare infinitive |
| Why it’s correct | Make even simple recipes look exciting means cause them to appear exciting. Use look without to after the object. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 9, parte 2, pregunta 10

| | |
|---|---|
| Frase con el hueco | Some enjoy teamwork, while others would rather (10) ___ work in a group. |
| Respuestas aceptadas | not |
| What this tests | Negative preference with would rather |
| Why it’s correct | Would rather not work expresses a preference to avoid working in a group. Not goes before the base verb work. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 9, parte 3, pregunta 24

| | |
|---|---|
| Frase con el hueco | The most (23) ___ (VALUE) use of AI may be as a guide that supports human teaching rather than becoming a (24) ___ (PLACE) for it. |
| Palabra dada | PLACE |
| Respuestas aceptadas | replacement |
| What this tests | Verb to noun with -ment |
| Why it’s correct | A replacement is something that takes the place of something else. Here, for it refers to human teaching. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 9, parte 4, pregunta 26

| | |
|---|---|
| Frase 1 | Organising the kitchen was quicker than I had expected. |
| Palabra clave | EXPECTED |
| Frase 2 | Organising the kitchen took ______ it would. |
| Respuestas aceptadas | less time than I expected |
| What this tests | Comparing duration with less … than |
| Why it’s correct | Took less time than I expected preserves the idea that the work was quicker. It would stands for it would take. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

### Examen 10

#### Examen 10, parte 1, pregunta 6

| | |
|---|---|
| Frase con el hueco | A short walk, for example, can help you calm down and (6) ___ your head before returning to work. |
| Opciones | A) empty<br>B) clear<br>C) free<br>D) open |
| Respuestas aceptadas | B) clear |
| What this tests | Fixed expression clear your head |
| Why it’s correct | Clear your head means regain a calm or clear state of mind. The walk can help before the person returns to work. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 10, parte 3, pregunta 21

| | |
|---|---|
| Frase con el hueco | This kind of active involvement may lead to better (21) ___ (RETAIN) of new words and ideas. |
| Palabra dada | RETAIN |
| Respuestas aceptadas | retention |
| What this tests | Verb to noun with a spelling change |
| Why it’s correct | Retention is the noun from retain. Better retention means remembering more of the new words and ideas. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 10, parte 3, pregunta 24

| | |
|---|---|
| Frase con el hueco | Even so, the continued (24) ___ (INCLUDE) of games in education seems increasingly likely. |
| Palabra dada | INCLUDE |
| Respuestas aceptadas | inclusion |
| What this tests | Verb to noun with a spelling change |
| Why it’s correct | Inclusion is the noun from include. The continued inclusion of games means continuing to use them in education. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 10, parte 4, pregunta 25

| | |
|---|---|
| Frase 1 | The restaurant was so popular that we had to book three days ahead. |
| Palabra clave | SUCH |
| Frase 2 | It was ______ we had to book three days ahead. |
| Respuestas aceptadas | such a popular restaurant that |
| What this tests | Result clause with such … that |
| Why it’s correct | Use such + a + adjective + singular noun to describe the restaurant, then that to introduce the result of its popularity. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 10, parte 4, pregunta 30

| | |
|---|---|
| Frase 1 | The market closed before we arrived. |
| Palabra clave | BY |
| Frase 2 | The market ______ we arrived. |
| Respuestas aceptadas | had closed by the time |
| What this tests | Past perfect with by the time |
| Why it’s correct | Had closed places the closure before the arrival. By the time we arrived provides the later reference point. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

### Examen 12

#### Examen 12, parte 4, pregunta 30

| | |
|---|---|
| Frase 1 | The weekend without wi-fi was more enjoyable than Dan had expected. |
| Palabra clave | AS |
| Frase 2 | Dan had not expected the weekend without wi-fi to be ______ it was. |
| Respuestas aceptadas | as enjoyable as |
| What this tests | Comparison with as … as |
| Why it’s correct | Dan had not expected it to be as enjoyable as it was. The second as introduces his actual experience as the point of comparison. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

### Examen 13

#### Examen 13, parte 3, pregunta 23

| | |
|---|---|
| Frase con el hueco | Taking part in local environmental projects can also encourage greater (23) ___ (SOCIAL), because people meet neighbours they might not otherwise speak to. |
| Palabra dada | SOCIAL |
| Respuestas aceptadas | sociability |
| What this tests | Adjective to noun through sociable |
| Why it’s correct | Sociability is the noun from sociable, which belongs to the social word family. Here it means being more inclined to spend time and interact with others. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 13, parte 4, pregunta 28

| | |
|---|---|
| Frase 1 | Daniel answered emails during his holiday even though it wasn't necessary. |
| Palabra clave | HAVE |
| Frase 2 | Daniel ______ emails during his holiday, but he did. |
| Respuestas aceptadas | did not have to answer<br>need not have answered |
| What this tests | Unnecessary past actions |
| Why it’s correct | Did not have to answer states that answering was unnecessary, and but he did confirms Daniel answered. Need not have answered includes both ideas in the verb phrase. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

### Examen 14

#### Examen 14, parte 4, pregunta 25

| | |
|---|---|
| Frase 1 | The sleep study was so convincing that the school changed its timetable. |
| Palabra clave | PERSUADED |
| Frase 2 | The sleep study ______ its timetable. |
| Respuestas aceptadas | persuaded the school to change |
| What this tests | Persuade + object + to-infinitive |
| Why it’s correct | Use persuaded + the school + to change. The study’s evidence convinced the school to change its timetable. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 14, parte 4, pregunta 30

| | |
|---|---|
| Frase 1 | Mia managed to get a seat although the bus was very crowded. |
| Palabra clave | DESPITE |
| Frase 2 | Mia managed to get a seat ______ very crowded. |
| Respuestas aceptadas | despite the bus being |
| What this tests | Concession with despite + -ing |
| Why it’s correct | Despite the bus being very crowded expresses the obstacle Mia managed to overcome. The -ing clause follows despite. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

### Examen 15

#### Examen 15, parte 3, pregunta 22

| | |
|---|---|
| Frase con el hueco | Her growing online audience brought increasing (22) ___ (RECOGNISE), and local businesses started requesting her images. |
| Palabra dada | RECOGNISE |
| Respuestas aceptadas | recognition |
| What this tests | Verb to noun with a spelling change |
| Why it’s correct | Recognition is the noun from recognise. Here it means that more people came to know and value Lena’s work. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 15, parte 4, pregunta 26

| | |
|---|---|
| Frase 1 | No other animal in the rescue centre could swim as quickly as the dolphin. |
| Palabra clave | FASTEST |
| Frase 2 | The dolphin was ______ the rescue centre. |
| Respuestas aceptadas | the fastest swimmer in |
| What this tests | Superlative with the fastest |
| Why it’s correct | The comparison with every other animal makes the dolphin the fastest swimmer in the centre. Use the definite article with the superlative. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

### Examen 16

#### Examen 16, parte 3, pregunta 17

| | |
|---|---|
| Frase con el hueco | A good night's sleep improves our mood, sharpens our memory and supports better (17) ___ (DECIDE) during the day. |
| Palabra dada | DECIDE |
| Respuestas aceptadas | decisions |
| What this tests | Verb to plural noun with a spelling change |
| Why it’s correct | Decision is the noun from decide. Better decisions means making choices of higher quality during the day. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 16, parte 4, pregunta 27

| | |
|---|---|
| Frase 1 | Tom only succeeded because his friends helped him promote the product online. |
| Palabra clave | WITHOUT |
| Frase 2 | Tom would not have succeeded ______ promoting the product online. |
| Respuestas aceptadas | without his friends’ help |
| What this tests | Unreal past condition with without |
| Why it’s correct | Without his friends’ help describes an imagined situation in which the friends did not help. Would not have succeeded gives the result in that situation. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

### Examen 18

#### Examen 18, parte 1, pregunta 2

| | |
|---|---|
| Frase con el hueco | A loose connection, they explained, can (2) ___ rise to the same symptoms as a failed switch. |
| Opciones | A) make<br>B) take<br>C) give<br>D) bring |
| Respuestas aceptadas | C) give |
| What this tests | Fixed expression give rise to |
| Why it’s correct | Give rise to means cause. A loose connection can cause the same signs as a failed switch. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

### Examen 19

#### Examen 19, parte 1, pregunta 1

| | |
|---|---|
| Frase con el hueco | A message on my phone gave me a door code and told me where I could (1) ___ up the key. |
| Opciones | A) pick<br>B) lift<br>C) raise<br>D) take |
| Respuestas aceptadas | A) pick |
| What this tests | Phrasal verb pick up |
| Why it’s correct | Pick up the key means collect it from the place specified in the message. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 19, parte 1, pregunta 2

| | |
|---|---|
| Frase con el hueco | Later, however, I realised what the system had accidentally (2) ___ out. |
| Opciones | A) taken<br>B) left<br>C) stayed<br>D) held |
| Respuestas aceptadas | B) left |
| What this tests | Phrasal verb leave out |
| Why it’s correct | Left out means omitted. Use left after had to describe what the system had omitted before the narrator realised it. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

### Examen 20

#### Examen 20, parte 1, pregunta 1

| | |
|---|---|
| Frase con el hueco | They are quick to record, allow tone of voice to (1) ___ through, and do not require both people to be free at the same moment. |
| Opciones | A) carry<br>B) pass<br>C) come<br>D) show |
| Respuestas aceptadas | C) come |
| What this tests | Phrasal verb come through |
| Why it’s correct | Come through means be apparent or perceptible. Here, the listener can hear the speaker’s tone in the voice note. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 20, parte 1, pregunta 2

| | |
|---|---|
| Frase con el hueco | That flexibility explains part of their appeal, but voice notes also have (2) ___. |
| Opciones | A) borders<br>B) limits<br>C) edges<br>D) ends |
| Respuestas aceptadas | B) limits |
| What this tests | Collocation have limits |
| Why it’s correct | Have limits means have restrictions or drawbacks. The example shows when voice notes can be less convenient. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 20, parte 1, pregunta 4

| | |
|---|---|
| Frase con el hueco | Problems occur when one person's convenient habit (4) ___ somebody else with extra work. |
| Opciones | A) leaves<br>B) causes<br>C) makes<br>D) brings |
| Respuestas aceptadas | A) leaves |
| What this tests | Leave someone with something |
| Why it’s correct | Leaves somebody else with extra work means the sender’s choice makes another person deal with that extra work. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 20, parte 1, pregunta 5

| | |
|---|---|
| Frase con el hueco | They (5) ___ their choice of format on the purpose. |
| Opciones | A) base<br>B) fit<br>C) match<br>D) connect |
| Respuestas aceptadas | A) base |
| What this tests | Base something on something |
| Why it’s correct | Base their choice on the purpose means use the purpose as the deciding factor when choosing a format. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 20, parte 1, pregunta 6

| | |
|---|---|
| Frase con el hueco | The skill is not choosing the newest tool, but (6) ___ into account what the other person needs. |
| Opciones | A) getting<br>B) taking<br>C) putting<br>D) bringing |
| Respuestas aceptadas | B) taking |
| What this tests | Fixed expression take into account |
| Why it’s correct | Taking something into account means considering it when deciding. The -ing form taking parallels choosing in the preceding clause. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 20, parte 2, pregunta 9

| | |
|---|---|
| Frase con el hueco | Anyone can take a book, provided they return one at some point or pass another copy (9) ___ to someone else. |
| Respuestas aceptadas | on |
| What this tests | Phrasal verb pass on |
| Why it’s correct | Pass a copy on means give it to the next person. On completes the phrasal verb, and to introduces the recipient. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 20, parte 2, pregunta 10

| | |
|---|---|
| Frase con el hueco | There is no membership card and nobody checks (10) ___ has borrowed what. |
| Respuestas aceptadas | who |
| What this tests | Embedded question with who |
| Why it’s correct | Who introduces the question of which person has borrowed each book. It is the subject of has borrowed. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 20, parte 2, pregunta 16

| | |
|---|---|
| Frase con el hueco | That accidental discovery is exactly (16) ___ the organisers hoped the shelf would encourage. |
| Respuestas aceptadas | what |
| What this tests | What clause |
| Why it’s correct | What the organisers hoped the shelf would encourage means the thing they wanted it to encourage. Here, that thing is the accidental discovery of a book. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 20, parte 3, pregunta 19

| | |
|---|---|
| Frase con el hueco | The team gradually learned to separate daily choices from decisions that needed wider (19) ___ (AGREE). |
| Palabra dada | AGREE |
| Respuestas aceptadas | agreement |
| What this tests | Verb to noun with -ment |
| Why it’s correct | Agreement is the noun from agree. Wider agreement means that more people need to agree on the decision. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 20, parte 3, pregunta 20

| | |
|---|---|
| Frase con el hueco | They also introduced clearer financial reports so that members could understand the (20) ___ (CONSEQUENT) of different options. |
| Palabra dada | CONSEQUENT |
| Respuestas aceptadas | consequences |
| What this tests | Adjective to plural noun |
| Why it’s correct | Consequences are the results of a choice. The report helps members see the different results each option could produce. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 20, parte 3, pregunta 21

| | |
|---|---|
| Frase con el hueco | In fact, it made some differences more (21) ___ (VISIBILITY). |
| Palabra dada | VISIBILITY |
| Respuestas aceptadas | visible |
| What this tests | Noun to adjective with a spelling change |
| Why it’s correct | Visible is the adjective from the same word family as visibility. More visible describes differences that have become easier to see. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 20, parte 3, pregunta 22

| | |
|---|---|
| Frase con el hueco | However, staff said they became more (22) ___ (WILL) to accept difficult decisions when they understood how those decisions had been reached. |
| Palabra dada | WILL |
| Respuestas aceptadas | willing |
| What this tests | Adjective + to-infinitive |
| Why it’s correct | Be willing to accept means be prepared to accept. Staff became more prepared to accept decisions once they understood the process. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 20, parte 3, pregunta 23

| | |
|---|---|
| Frase con el hueco | Co-operatives require time, trust and (23) ___ (PATIENT). |
| Palabra dada | PATIENT |
| Respuestas aceptadas | patience |
| What this tests | Adjective to noun with a spelling change |
| Why it’s correct | Patience is the noun from patient. It completes the list of things co-operatives require alongside time and trust. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 20, parte 4, pregunta 28

| | |
|---|---|
| Frase 1 | We could enter the laboratory only after putting on protective glasses. |
| Palabra clave | ALLOWED |
| Frase 2 | We were not ______ the laboratory until we had put on protective glasses. |
| Respuestas aceptadas | allowed to enter |
| What this tests | Passive permission and not … until |
| Why it’s correct | Were not allowed to enter places the restriction on the people entering. Until introduces the point when the restriction ended. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

## 3. Partes 5 a 7 — decisiones

### Cómo cuadran los números

Hay 440 borradores, uno por pregunta puntuable. No hay un tercer grupo suelto.

| Grupo | Número | Relación |
|---|---:|---|
| Borradores | 440 | 120 de Parte 5, 120 de Parte 6 y 200 de Parte 7 |
| Encajan con lo publicado | 396 | La cita está en el texto de hoy y la clave no cambia |
| Hay que decidir pregunta, opciones o clave | 44 | No forman parte de las 396 |
| Frases de repuesto de Parte 6 | 18 | Van dentro de las 396, no son un grupo aparte |

396 + 44 = 440. Las 18 frases de repuesto están contadas dentro de las 396: su borrador cita el texto publicado y la letra de la clave no cambia. Lo que no está publicado es la frase nueva del hueco. Si el equipo aprueba una frase nueva, ese borrador deja de servir tal cual y hay que reescribir la explicación para la frase nueva. Si se mantiene la frase actual, el borrador ya encaja.

Los seis retoques de enunciado que ya están publicados también caen dentro de las 396. Las correcciones de copia y las burbujas guardadas no entran en el 440: son cambios del pasaje o textos ya guardados en producción.

### Retoques que ya están publicados

No hace falta volver a aprobarlos. El enunciado que ve el alumno ya es el de la propuesta. En Part 7 el borrador añade a veces el «Who» inicial; el resto de la frase ya está.

| Examen | Parte | Pregunta | Enunciado publicado |
|---|---|---|---|
| 8 | 5 | 34 | Which less obvious source of tension does the writer mention for a crew on a long mission? |
| 16 | 7 | 45 | Who says that the information collected by an invention became more valuable to them than the time it saved at the checkout? |
| 16 | 7 | 47 | Who changed their mind after discovering how much time and physical effort an old household task required? |
| 17 | 7 | 43 | discovered that the most useful part of a visit happened before most tourists arrived? |
| 18 | 7 | 47 | Who says a practical shared task makes conversation easier between people of different ages? |
| 20 | 7 | 44 | Who could keep a conversation going after using the wrong word by pointing to the bicycle part they were working on? |

### Correcciones de copia todavía en el texto

Son independientes de los 440 borradores. Siguen en el texto publicado.

| | |
|---|---|
| Dónde | Examen 1, parte 5 |
| Texto publicado | ills. I was convinced that volunteering was just another bullet point, a way to check a box rather than an experience that would change how I thought about work. On my fir |
| Propuesta | tick a box |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

| | |
|---|---|
| Dónde | Examen 1, parte 5 |
| Texto publicado | bout discovering what I actually enjoy doing. Looking back, I can also laugh at some minor mistakes that day one, when I proudly tried to hand a screwdriver to someone who didn’t actually want |
| Propuesta | some minor mistakes I made on my first day |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

| | |
|---|---|
| Dónde | Examen 2, parte 5 |
| Texto publicado | t that enable such rooftop projects to become meaningful parts of urban living. Word count: 598 Questions 31. What is the main focus of the article? A. The environmental |
| Propuesta | Quitar la nota interna de recuento de palabras que quedó después del pasaje. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

| | |
|---|---|
| Dónde | Examen 1, parte 6 |
| Texto publicado | the Saturday with a bag of things nobody could possibly want: a chipped mug, a scarf worn thin at the elbows and a desk lamp with an unfashionable shade. The lamp went first, claimed withi |
| Propuesta | a scarf worn thin at the ends |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

| | |
|---|---|
| Dónde | Examen 1, parte 7 |
| Texto publicado | guish between what actually happened and what might be remembered inaccurately. I now value everyday stories equally, even more than big historical events, but I try to remain patient and cautious to avoid mixing emotion with verified |
| Propuesta | I now value everyday stories at least as much as major historical events |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

| | |
|---|---|
| Dónde | Examen 1, parte 7 |
| Texto publicado | talk about their experiences. For each question, choose from the people (A–D). The people may be chosen more than once. Which person…? The people may be chosen more than once. 43 Who began their wor |
| Propuesta | Quitar la instrucción duplicada. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

### Burbujas ya guardadas

En Reading hay cuatro explicaciones guardadas, todas del examen 1. La auditoría contaba tres. La cuarta no tiene número de pregunta.

| | |
|---|---|
| Examen 1, parte 5, pregunta 31 | The text says: "I signed up to volunteer at the local community repair workshop for what I now admit was a distinctly selfish reason." This shows that the narrator acknowledges their initial motive for volunteering was self-serving, indicating a level of self-awareness about their intentions. |
| Atención | La cita sigue en el texto. La pregunta 31 está entre las 44: si se aprueba el enunciado nuevo, esta burbuja hay que reescribirla. |

| | |
|---|---|
| Examen 1, parte 6, pregunta 37 | The text says: "Opening them only made matters worse, because most held nothing more than odds and ends I had packed out of habit rather than need." This shows that the contents of the boxes were not useful or meaningful, which aligns with the idea that simply labelling them 'keep' provided no real insight into their value or necessity. |
| Atención | Encaja con la frase publicada. Esta pregunta no tiene frase de repuesto. Se puede mantener, salvo que se quiera el formato nuevo de evidencia. |

| | |
|---|---|
| Examen 1, parte 6, sin número de pregunta | The correct answer, C), effectively captures the emotional conflict the narrator experiences regarding the hand-knitted blanket, emphasizing the distinction between practical utility and sentimental value. |
| Atención | No está unida a un número de ítem. Habla de una manta, no de las cajas de la pregunta 37, que es la única clave C de esta parte. Hay que decidir si se borra o a qué pregunta pertenece. |

| | |
|---|---|
| Examen 1, parte 7, pregunta 49 | The text says: "I now value everyday stories equally, even more than big historical events." This shows that Maya values ordinary community stories more than widely known historical events. |
| Atención | Cita la frase que la corrección de copia quiere cambiar, y el enunciado de la 49 está entre las 44. Si se aprueba cualquiera de las dos cosas, esta burbuja queda desfasada. |

### 44 preguntas cuya propuesta cambia el enunciado, las opciones o la clave

En cada ficha, la cita es la del borrador. Salvo que la ficha diga lo contrario, esa cita está en el pasaje publicado. La columna de la derecha es lo que habría que publicar junto con la explicación. Mientras no se apruebe, el alumno sigue viendo la columna de la izquierda.

#### Examen 1, parte 5, pregunta 31

| | |
|---|---|
| Qué mejora | La pregunta publicada es más amplia que la prueba del texto. La propuesta pregunta solo cómo ve ahora el narrador su motivo inicial, y la cita del motivo egoísta sostiene una única opción. |
| Pregunta publicada | Which statement best describes the narrator’s attitude towards their initial motive for volunteering? |
| Pregunta propuesta | How does the narrator now view their original reason for joining the workshop? |
| Opciones publicadas | A. They admitted their motive was somewhat selfish<br>B. They felt proud of making a strategic career decision<br>C. They believed the motive was entirely genuine<br>D. They considered the motive to be irrelevant to the experience. |
| Opciones propuestas | A. They acknowledge that it was mainly about improving their own prospects.<br>B. They regard it as an early sign that they wanted to work with people.<br>C. They believe it showed a genuine interest in the workshop’s aims.<br>D. They see it as a practical decision they would make again for the same reason. |
| Clave actual | A |
| Clave propuesta | A |
| Cita que respalda la propuesta | “I signed up to volunteer at the local community repair workshop for what I now admit was a distinctly selfish reason: I was certain that adding some volunteer work to my CV would impress future employers and help me stand out in job applications.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 1, parte 5, pregunta 33

| | |
|---|---|
| Qué mejora | La pregunta publicada pide cómo se sintió el visitante y por qué importaba, pero la clave solo describe el sentimiento. La propuesta pregunta qué aprendió el narrador, y una sola opción lo explica. |
| Pregunta publicada | How did the visitor with the broken radio feel, and why was this significant for the narrator? |
| Pregunta propuesta | What did the encounter with the visitor and his radio teach the narrator? |
| Opciones publicadas | A. Confident because he understood the repair process<br>B. Frustrated at the workshop’s slow service<br>C. Unconcerned about the simplicity of the repair<br>D. Embarrassed, and afraid that needing help would reflect badly on him. |
| Opciones propuestas | A. People are more comfortable if they can watch a repair being carried out.<br>B. Visitors generally want to learn enough to fix their own equipment.<br>C. A simple repair should be explained before a visitor describes the problem.<br>D. The way help is offered can affect whether someone feels embarrassed about needing it. |
| Clave actual | D |
| Clave propuesta | D |
| Cita que respalda la propuesta | “He was sheepish about not understanding even such a simple fix, and I could tell he worried that asking for help would make him seem silly.” · “I learned then that the way I spoke to him mattered — explaining the problem without assuming any prior knowledge, avoiding jargon, and most importantly, not making him feel foolish for not knowing how to fix something so ordinary.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 1, parte 5, pregunta 36 — cambio de clave

| | |
|---|---|
| Qué mejora | La pregunta publicada y la clave C no siguen el cambio desde el principio hasta el final. La propuesta sigue ese cambio y pasa la clave a D. |
| Pregunta publicada | What is the main theme of the article? |
| Pregunta propuesta | Which change in the narrator’s priorities is shown across the article? |
| Opciones publicadas | A. How volunteering can help develop practical repair skills<br>B. Strategies for improving job applications with volunteer experience<br>C. The unexpected personal insights gained through volunteering<br>D. The importance of technical knowledge in community workshops. |
| Opciones propuestas | A. From wanting to organise people to wanting to repair things independently.<br>B. From wanting to learn practical skills to focusing mainly on how others viewed their achievements.<br>C. From wanting a different career to valuing the same work they had originally planned to do.<br>D. From wanting to improve a CV to looking for work that feels personally rewarding. |
| Clave actual | C |
| Clave propuesta | D |
| Cita que respalda la propuesta | “I signed up to volunteer at the local community repair workshop for what I now admit was a distinctly selfish reason: I was certain that adding some volunteer work to my CV would impress future employers and help me stand out in job applications.” · “The CV still includes a note about my volunteering, but the real benefit is a changed understanding of the kind of work I find fulfilling.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 1, parte 7, pregunta 48

| | |
|---|---|
| Qué mejora | La propuesta limita el enunciado al tiempo y a las reparaciones rutinarias que Tom dice no haber esperado. |
| Enunciado publicado | Who mentions initial enthusiasm fading due to the slower, less exciting nature of the work? |
| Enunciado propuesto | Who says that the work took longer and involved more routine repairs than they had expected? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | B |
| Clave propuesta | B |
| Cita que respalda la propuesta | B · Tom, cinema restoration volunteer · “Yet, the restoration has taken much longer than I expected and is less exciting than I hoped — a lot of the work involves tedious repairs.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 1, parte 7, pregunta 49

| | |
|---|---|
| Qué mejora | La propuesta separa el valor de las historias cotidianas del trabajo físico de otra sección. La cita de Maya es la que sostiene A. |
| Enunciado publicado | Who values ordinary community stories more than widely known historical events? |
| Enunciado propuesto | Who says that everyday stories can be at least as valuable as major historical events? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | A |
| Clave propuesta | A |
| Cita que respalda la propuesta | A · Maya, oral-history volunteer · “I now value everyday stories at least as much as major historical events, but I try to remain patient and cautious to avoid mixing emotion with verified information.” |
| Aviso | La cita usa la redacción propuesta, «at least as much as major historical events». En el texto publicado Maya dice: «I now value everyday stories equally, even more than big historical events». Esa frase está también en las correcciones de copia. |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 1, parte 7, pregunta 52

| | |
|---|---|
| Qué mejora | La propuesta pide el trabajo físico de reparación junto al equipo, que es el dato que distingue a Tom. |
| Enunciado publicado | Who views working with others as an important and enjoyable part of their contribution? |
| Enunciado propuesto | Who particularly enjoys doing physical repair work alongside the rest of the team? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | B |
| Clave propuesta | B |
| Cita que respalda la propuesta | B · Tom, cinema restoration volunteer · “Getting my hands dirty cleaning and fixing parts of the place has been rewarding, especially working alongside others in the team.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 2, parte 5, pregunta 31

| | |
|---|---|
| Qué mejora | Separa el propósito del primer párrafo de las preguntas siguientes sobre la rota, el señor Hall y la conclusión. |
| Pregunta publicada | What is the main focus of the article? |
| Pregunta propuesta | What does the opening paragraph establish about the rooftop project? |
| Opciones publicadas | A. The environmental benefits of rooftop gardens in cities<br>B. How shared rooftop spaces affect residents’ daily lives<br>C. The financial costs of transforming rooftops into gardens<br>D. The architectural challenges of rooftop renovations. |
| Opciones propuestas | A. The garden had already solved most of the practical problems in the building.<br>B. The first aim was to make better use of an area that had been left empty.<br>C. The residents had agreed how to divide the space before work began.<br>D. The environmental results were the main reason the residents supported the garden. |
| Clave actual | B |
| Clave propuesta | B |
| Cita que respalda la propuesta | “What started as a simple idea to make better use of unused rooftop areas has become a small but lively community project.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 2, parte 5, pregunta 33

| | |
|---|---|
| Qué mejora | Separa la experiencia del señor Hall del resto de ideas del texto. |
| Pregunta publicada | Why did the volunteers decide to change the access and maintenance rules? |
| Pregunta propuesta | Why did the volunteers introduce a rota and scheduled access times? |
| Opciones publicadas | A. Because the garden was not popular with most residents<br>B. Due to problems caused by unclear responsibilities and misuse<br>C. Because they wanted to restrict access to certain residents<br>D. Due to complaints about the quality of the plants. |
| Opciones propuestas | A. They needed to recruit extra gardeners to increase the size of the project.<br>B. They had to make maintenance more reliable and manage competing uses of the space.<br>C. They wanted to give the original gardeners priority whenever the roof was open.<br>D. They hoped to solve a problem with the way the roof itself had been built. |
| Clave actual | B |
| Clave propuesta | B |
| Cita que respalda la propuesta | “The absence of clear arrangements sometimes left plants neglected and the garden looking unkempt.” · “This adjustment aimed to respect the quiet atmosphere preferred by gardeners while allowing social events at agreed times.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 2, parte 5, pregunta 34

| | |
|---|---|
| Qué mejora | Separa el motivo de la rota de las otras preguntas del mismo texto. |
| Pregunta publicada | How does Mr Hall’s opinion of the rooftop space change over time? |
| Pregunta propuesta | What first led Mr Hall to spend time on the roof? |
| Opciones publicadas | A. He initially disliked the project but later appreciated its calm atmosphere<br>B. He was always enthusiastic and constantly used the garden for social events<br>C. He refused to accept the rooftop changes and avoided the space entirely<br>D. He preferred the rooftop to become a parking area instead. |
| Opciones propuestas | A. He was looking for somewhere to clear his head.<br>B. He wanted to help with the watering while others were away.<br>C. He went to see whether the rules had made events quieter.<br>D. He had been invited to join a gardening activity. |
| Clave actual | A |
| Clave propuesta | A |
| Cita que respalda la propuesta | “However, after spending some time on the rooftop to clear his head during a stressful period, he came to appreciate the calm and fresh air it offered.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 2, parte 5, pregunta 35

| | |
|---|---|
| Qué mejora | La propuesta pregunta por la conclusión general, no por un detalle que ya cubre otra pregunta. |
| Pregunta publicada | Why does the author include the example of Mr Hall? |
| Pregunta propuesta | Why does the writer include Mr Hall’s experience? |
| Opciones publicadas | A. To show that rooftop spaces always attract everyone’s attention equally<br>B. To demonstrate an unexpected benefit of shared spaces beyond gardening<br>C. To provide evidence that some residents disapprove of rooftop gardens<br>D. To emphasise that gardening should be the only use of rooftops. |
| Opciones propuestas | A. To show how objections to a project can be resolved through scheduled access.<br>B. To show that a shared space can benefit people who do not take part in its planned activities.<br>C. To illustrate why residents should be given a say in how a garden is maintained.<br>D. To explain how the organisers found out which activities residents preferred. |
| Clave actual | B |
| Clave propuesta | B |
| Cita que respalda la propuesta | “Though he doesn’t participate in gardening or social events, he now values having the space as a resource for peace and relaxation.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 2, parte 7, pregunta 43

| | |
|---|---|
| Qué mejora | La publicada y otra pregunta pedían las dos un tiempo de concentración protegido. Esta se queda con la tutoría: Charlie esperaba ir más lento y tuvo que revisar procedimientos. |
| Enunciado publicado | Who struggled at first because a new responsibility meant explaining familiar work to someone else? |
| Enunciado propuesto | Who initially expected a new role to slow them down and found they had to rethink procedures they took for granted? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | C |
| Clave propuesta | C |
| Cita que respalda la propuesta | C · Charlie - mentoring a new colleague · “When I was asked to mentor a new team member, my first thought was that it would add extra workload and slow me down.” · “Mentoring requires patience because explaining what’s second nature to me means reflecting on procedures I’d never questioned before.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 2, parte 7, pregunta 52

| | |
|---|---|
| Qué mejora | Se queda con el hábito de anotar lo que se atenderá después del periodo protegido, que es lo que dice Alex. |
| Enunciado publicado | Who focuses on finishing demanding tasks without interruptions rather than shortening the workday? |
| Enunciado propuesto | Who got into the habit of writing down questions or thoughts to deal with after a protected work period? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | A |
| Clave propuesta | A |
| Cita que respalda la propuesta | A · Alex - protected focus periods · “However, I learnt to jot down thoughts and handle them later, which helped maintain my flow.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 3, parte 7, pregunta 46

| | |
|---|---|
| Qué mejora | La publicada generalizaba de más. La propuesta limita la idea a Nadia, que casi no ha hablado con nadie fuera de la familia. |
| Enunciado publicado | Who has no sense of the impression they make on a listener? |
| Enunciado propuesto | Who cannot tell how they sound to people outside the family because they have hardly spoken to any? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | B |
| Clave propuesta | B |
| Cita que respalda la propuesta | B · Nadia · “In two years I have not said more than a sentence to anyone outside the family, so I have no idea what I sound like to a stranger.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 4, parte 7, pregunta 43

| | |
|---|---|
| Qué mejora | La publicada exageraba lo que le habría pasado al edificio. La propuesta usa la frase de Marged: alquilarlo era la única forma de justificar el coste. |
| Enunciado publicado | Who began letting because a building would otherwise have been lost? |
| Enunciado propuesto | Who rented out a converted building because letting it was the only way to justify the cost of bringing it back into use? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | B |
| Clave propuesta | B |
| Cita que respalda la propuesta | B · Marged · “I did the conversion because I would rather it was used than sold, and letting it was the only way to justify what that cost.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 4, parte 7, pregunta 45

| | |
|---|---|
| Qué mejora | La publicada atribuía la reserva doble al sistema de reservas. Josephine dice que su propio registro falló y que aun así encontró cama. |
| Enunciado publicado | Who absorbed the consequences of an error made by the booking system? |
| Enunciado propuesto | Who found a bed for both parties when their own record of bookings proved wrong? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | D |
| Clave propuesta | D |
| Cita que respalda la propuesta | D · Josephine · “It has been wrong twice, in fairness, and on both occasions I found the second party a bed here anyway.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 5, parte 7, pregunta 50

| | |
|---|---|
| Qué mejora | La propuesta usa el dato que solo dice Oliver: al principio coordinar a los voluntarios fue difícil. |
| Enunciado publicado | Who admits that the hardest part at the start was managing the people involved? |
| Enunciado propuesto | Who found it difficult at first to organise the people who had volunteered? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | D |
| Clave propuesta | D |
| Cita que respalda la propuesta | D · Oliver · “At first, coordinating volunteers was tough, but witnessing the transformation of these neglected areas made it worthwhile.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 5, parte 7, pregunta 52

| | |
|---|---|
| Qué mejora | La propuesta se queda con la idea de Oliver de que los vecinos cuidan más un espacio cuando sienten que es suyo. |
| Enunciado publicado | Who has observed a shift in community feeling towards shared spaces? |
| Enunciado propuesto | Who believes that residents are more likely to care for a space when they feel it belongs to them? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | D |
| Clave propuesta | D |
| Cita que respalda la propuesta | D · Oliver · “The sense of ownership that residents feel towards these spaces contributes significantly to their upkeep and preservation.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 6, parte 7, pregunta 45

| | |
|---|---|
| Qué mejora | Separa el día entero en museos del ferrocarril, que aburriría a los amigos de Noah, de otros gustos del texto. |
| Enunciado publicado | Who explains that solo travel suits them because it allows them to focus fully on a personal interest? |
| Enunciado propuesto | Who values being able to spend a whole day exploring one subject that most of their friends would find uninteresting? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | D |
| Clave propuesta | D |
| Cita que respalda la propuesta | D · Noah Kerr · “On a recent trip to northern Italy, I spent an entire day comparing small railway museums, which would have bored most of my friends.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 6, parte 7, pregunta 47

| | |
|---|---|
| Qué mejora | La propuesta sigue el cambio de Marta: después de perder un enlace, reserva las primeras noches. |
| Enunciado publicado | Who decided to alter the way they prepare for trips after finding one aspect too unplanned? |
| Enunciado propuesto | Who began reserving the first few nights of a trip after an over-flexible itinerary caused problems? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | C |
| Clave propuesta | C |
| Cita que respalda la propuesta | C · Marta Villiers · “After missing a connection in Prague, I found myself wishing I had booked at least the first few nights in advance.” · “I reserve accommodation for the start of a trip, then leave room for last-minute choices later on.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 7, parte 5, pregunta 31

| | |
|---|---|
| Qué mejora | La propuesta hace que esta pregunta explique la rutina inicial que no funcionó, y deja el argumento general para la pregunta 36. |
| Pregunta publicada | What point does the writer make in the opening paragraph? |
| Pregunta propuesta | What point does the opening make about the people who buy trainers and join a gym? |
| Opciones publicadas | A. People often spend too much money before deciding what kind of exercise they enjoy<br>B. Fitness plans usually fail because they are based on sudden, unrealistic changes<br>C. Gym memberships are less useful than people expect them to be<br>D. The hardest part of getting fit is finding time in a busy schedule. |
| Opciones propuestas | A. Buying equipment makes it easier to maintain a demanding plan.<br>B. Their plans are hard to sustain when the changes fit poorly into daily life.<br>C. They tend to lose interest when they cannot see a quick improvement in fitness.<br>D. Their main difficulty is choosing between exercising at home and at a gym. |
| Clave actual | B |
| Clave propuesta | B |
| Cita que respalda la propuesta | “Two weeks later, the trainers are by the door, the gym card is in a drawer and the plan has quietly disappeared.” · “The routines that last are usually the ones that fit into daily life so neatly that they barely feel like routines at all.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 7, parte 7, pregunta 44

| | |
|---|---|
| Qué mejora | La publicada podía leerse como una fingida preocupación. Nikhil dice que la comodidad se usa a menudo como excusa, y la propuesta se queda con eso. |
| Enunciado publicado | Who suggests that people sometimes pretend something is difficult simply because it suits them? |
| Enunciado propuesto | Who thinks convenience is sometimes used as an excuse for keeping less sustainable habits? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | B |
| Clave propuesta | B |
| Cita que respalda la propuesta | B · Nikhil Patel · “Even so, I do think convenience is often just an excuse.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 5, pregunta 32

| | |
|---|---|
| Qué mejora | Quita una comparación de ánimo y nutrición que el texto no sostiene, y deja la comparación del equipo. |
| Pregunta publicada | Why does the writer compare a broken coffee machine with a failed water recycling system? |
| Pregunta propuesta | What does the contrast between the coffee machine and the water recycling system illustrate? |
| Opciones publicadas | A. To show that some equipment problems become far more serious on distant missions<br>B. To suggest that astronauts in Earth orbit already face unnecessary discomfort<br>C. To explain why water will replace other drinks on future spacecraft<br>D. To criticise designers for paying attention to unimportant machinery. |
| Opciones propuestas | A. The systems that support ordinary life can be critical to the success of a long mission.<br>B. Keeping crews comfortable is generally more difficult than keeping essential equipment working.<br>C. A crew will normally find it harder to repair everyday devices than to maintain essential systems.<br>D. Distance from Earth can make all types of breakdown equally serious. |
| Clave actual | A |
| Clave propuesta | A |
| Cita que respalda la propuesta | “If the coffee machine breaks in orbit around Earth, it is irritating; if the water recycling system fails halfway to Mars, it may threaten the whole mission.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 5, pregunta 33

| | |
|---|---|
| Qué mejora | Mantiene el huerto de a bordo como pregunta distinta de la comparación del equipo. |
| Pregunta publicada | What can be inferred from the paragraph about growing plants on board? |
| Pregunta propuesta | What additional benefit might an onboard garden bring to a long mission? |
| Opciones publicadas | A. Fresh food will probably replace stored meals completely<br>B. Scientists have proved that astronauts work better after gardening<br>C. Plants may be valuable mainly because of their psychological effect<br>D. Space agencies are more concerned with appearance than nutrition. |
| Opciones propuestas | A. It could make stored food unnecessary on some missions.<br>B. It could give crews a way to test whether they are getting enough vitamins.<br>C. Familiar plants could lift the crew’s mood in an artificial environment.<br>D. Fresh ingredients could make it easier to keep meals small and light. |
| Clave actual | C |
| Clave propuesta | C |
| Cita que respalda la propuesta | “Some scientists are testing ways of growing salad leaves and herbs in small onboard gardens, not because astronauts cannot survive without fresh flavour, but because familiar smells and colours may improve mood.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 8, parte 7, pregunta 43

| | |
|---|---|
| Qué mejora | A y B hablan las dos de una interrupción. La propuesta identifica la tormenta y el hábito posterior de viajar en tren, que es lo que dice Liam. |
| Enunciado publicado | Who changed their mind after an unexpected event showed that their usual form of transport was not as dependable as they had believed? |
| Enunciado propuesto | Who began using trains for most domestic trips after a storm left them stranded at an airport? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | A |
| Clave propuesta | A |
| Cita que respalda la propuesta | A · Liam Porter · “That changed after a winter storm left me sleeping on an airport bench while the rail services were mostly back to normal by morning.” · “Since then, I still fly for some journeys abroad, yet for trips within the country I nearly always choose the train.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 11, parte 7, pregunta 51

| | |
|---|---|
| Qué mejora | La publicada encajaba con la bibliotecaria y con el presentador. La propuesta se queda con Rafi: el hábito depende de hacerle sitio. |
| Enunciado publicado | Who argues that the present enthusiasm for reading will continue only if certain conditions are met? |
| Enunciado propuesto | Who argues that people must actively make room for reading if it is to become a lasting habit? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | D |
| Clave propuesta | D |
| Cita que respalda la propuesta | D · Rafi Khan, presenter · “Whether that habit survives depends on making room for it, not just admiring it from a distance.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 12, parte 5, pregunta 34

| | |
|---|---|
| Qué mejora | Ancla el efecto de las dudas de otras personas, en vez de una idea general del texto. |
| Pregunta publicada | What is the writer's attitude in the fifth paragraph towards other people's reactions to an unusual career path? |
| Pregunta propuesta | How does the writer view the doubts that family members and former colleagues express? |
| Opciones publicadas | A. amused that they are often based on jealousy<br>B. critical of their failure to notice creative talent<br>C. sympathetic to the pressure they can put on someone<br>D. surprised that they remain so negative nowadays |
| Opciones propuestas | A. They suggest that the business is unlikely to survive its first year.<br>B. They are a helpful test of whether someone can deal with customers.<br>C. They can undermine confidence even when the new venture is developing well.<br>D. They matter mostly when the person has yet to earn any money from the hobby. |
| Clave actual | C |
| Clave propuesta | C |
| Cita que respalda la propuesta | “When people ask what you do, saying "I'm trying to make a living from restoring old furniture" can sound uncertain even if the business is developing well.” · “Such reactions can make people doubt themselves, not because the new path is wrong, but because it has fewer recognised milestones.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 12, parte 5, pregunta 35

| | |
|---|---|
| Qué mejora | Pasa a probar una expresión en su contexto, para no repetir el tema de realismo de la pregunta 36. |
| Pregunta publicada | What does the writer mean by saying that people should "see it clearly, not romantically"? |
| Pregunta propuesta | What does the writer mean by saying that an unconventional career has ‘fewer recognised milestones’? |
| Opciones publicadas | A. They should think realistically about both the rewards and the difficulties of turning a hobby into a career<br>B. They should stop treating the hobby as enjoyable once they begin earning money from it<br>C. They should try to protect the hobby completely from market pressures and customer expectations<br>D. They should only turn a hobby into a career if other people consider the decision sensible. |
| Opciones propuestas | A. There are fewer familiar signs by which people can judge how far they have progressed.<br>B. The financial risks decrease more quickly than they do in a conventional career.<br>C. People are generally promoted earlier when they work for themselves.<br>D. The work feels less rewarding until former colleagues begin to take it seriously. |
| Clave actual | A |
| Clave propuesta | A |
| Cita que respalda la propuesta | “Society still tends to respect conventional job titles more than self-created ones, particularly during the messy middle stage when income is irregular.” · “Such reactions can make people doubt themselves, not because the new path is wrong, but because it has fewer recognised milestones.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 12, parte 7, pregunta 48

| | |
|---|---|
| Qué mejora | Pregunta por el motivo original de la compra. Rosa la compró porque perdía mensajes mientras iba en bici. |
| Enunciado publicado | Who refers to using a smart device for convenience while travelling locally? |
| Enunciado propuesto | Who bought a smart device because they were missing messages while cycling to work? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | A |
| Clave propuesta | A |
| Cita que respalda la propuesta | A · Rosa Mendez · “I bought it initially because I kept missing messages while cycling across town to my bakery.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 13, parte 5, pregunta 35

| | |
|---|---|
| Qué mejora | Usa el párrafo de la recompensa emocional, en lugar de una actitud general que la pregunta no localizaba. |
| Pregunta publicada | What is the writer's attitude towards people who fail to notice how much they are spending? |
| Pregunta propuesta | Why might someone buy something they had no intention of getting after a difficult day? |
| Opciones publicadas | A. impatient, because they should have learnt from past mistakes<br>B. sympathetic, because this reflects a normal human tendency<br>C. doubtful, because many people exaggerate how little they realise<br>D. amused, because shopping habits are often slightly ridiculous |
| Opciones propuestas | A. Choosing a product helps them work out what they need most urgently.<br>B. Making a purchase can briefly restore a feeling of control or comfort.<br>C. An unplanned order often costs less than one they have considered for a long time.<br>D. They may be trying to make up for an earlier purchase they regret. |
| Clave actual | B |
| Clave propuesta | B |
| Cita que respalda la propuesta | “Buying can create a brief sense of control, comfort or reward, especially after a difficult day.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 13, parte 7, pregunta 43

| | |
|---|---|
| Qué mejora | La publicada atribuía la queja a la gente del lugar. Luca habla de las decisiones tomadas sin preguntar a quienes viven y trabajan allí. |
| Enunciado publicado | Who believes local people are most frustrated because they are left out of important choices? |
| Enunciado propuesto | Who says the lack of consultation with residents bothers them more than the number of visitors? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | A |
| Clave propuesta | A |
| Cita que respalda la propuesta | A · Luca Ferris, café owner · “What bothers me most is not the number of tourists, but the way decisions are made without asking those of us who live and work here.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 14, parte 7, pregunta 43

| | |
|---|---|
| Qué mejora | A y C aprendieron las dos fuera del camino previsto. La propuesta usa el dato de los disfraces y el problema de diseño, que es el de Nina. |
| Enunciado publicado | Who realised from an activity outside their main job what kind of work suited them better? |
| Enunciado propuesto | Who discovered through making things for an evening group that they wanted work with practical design problems to solve? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | C |
| Clave propuesta | C |
| Cita que respalda la propuesta | C · Nina Kowalska · “Then, while making costumes for a local theatre group in the evenings, I noticed how absorbed I became when time was short and a design problem needed fixing.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 14, parte 7, pregunta 50

| | |
|---|---|
| Qué mejora | La propuesta junta los dos datos de Nina: se quedó porque se le daba bien y aun así se sentía despegada del trabajo. |
| Enunciado publicado | Who stayed in a suitable profession for some time despite a sense that it was not really right for them? |
| Enunciado propuesto | Who stayed in a profession because they were good at it, even though they felt little connection with the work? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | C |
| Clave propuesta | C |
| Cita que respalda la propuesta | C · Nina Kowalska · “In the end, I trained as an accountant and stayed in the profession longer than expected because I was good at it.” · “Even so, I always felt slightly detached from what I was doing.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 15, parte 5, pregunta 35

| | |
|---|---|
| Qué mejora | Distingue a qué apunta la referencia hacia atrás de la conclusión que esa referencia introduce. |
| Pregunta publicada | In the fifth paragraph, what does 'that sense' refer to? |
| Pregunta propuesta | In the fifth paragraph, what does ‘In that sense’ refer back to? |
| Opciones publicadas | A. the belief that transport experts are expecting too much from the technology<br>B. the possibility that vehicles will still need checking when conditions are difficult<br>C. the claim that the term driverless transport creates confusion for the public<br>D. the idea that automation is more likely to alter jobs than remove people entirely |
| Opciones propuestas | A. Transport experts’ fear that the public will expect the technology to arrive too quickly.<br>B. The view that new transport systems should be introduced first in controlled settings.<br>C. The belief that members of the public will continue to distrust automated transport.<br>D. The continuing need for people to monitor vehicles, maintain equipment and step in when needed. |
| Clave actual | D |
| Clave propuesta | D |
| Cita que respalda la propuesta | “In reality, remote supervisors may still need to monitor vehicles, maintenance teams will have to check sensors constantly, and control-room staff may be required to step in when conditions become too complex.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 15, parte 7, pregunta 46

| | |
|---|---|
| Qué mejora | A y D critican las dos la atención a lo espectacular. La propuesta usa donaciones y prevención, que es lo que dice Sofia. |
| Enunciado publicado | Who says that public attention tends to focus on the most dramatic aspect of the issue rather than the most effective one? |
| Enunciado propuesto | Who says dramatic stories attract donations even though they personally value preventing problems most? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | D |
| Clave propuesta | D |
| Cita que respalda la propuesta | D · Sofia Petrescu · “It’s not glamorous, and donations usually increase only after a dramatic story appears online, yet prevention remains the part of the work I value most.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 15, parte 7, pregunta 50 — cambio de clave

| | |
|---|---|
| Qué mejora | La clave publicada es B, pero la cita de la comunidad pesquera y de los ingresos es de Megan, la sección C. |
| Enunciado publicado | Who points out that support from local people can depend on economic realities? |
| Enunciado propuesto | Who says restrictions were difficult for local people to accept while their earnings depended on the activity being restricted? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | B |
| Clave propuesta | C |
| Cita que respalda la propuesta | C · Megan Doyle · “Like many others on the harbour, I assumed the scientists had arrived with tidy theories and no understanding of how families here earn a living.” · “The early months were difficult, especially when catches fell and neighbours said we had been naive.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 16, parte 7, pregunta 52

| | |
|---|---|
| Qué mejora | A y C describen las dos inventos poco visibles. La propuesta pide las decisiones de pedido que permite el código de barras, que es lo que dice Rosa. |
| Enunciado publicado | Who suggests that the importance of an invention is often overlooked because it is not especially impressive? |
| Enunciado propuesto | Who values an unobtrusive invention because it supports decisions customers rarely see, such as what a shop needs to order? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | C |
| Clave propuesta | C |
| Cita que respalda la propuesta | C · Rosa Mendez · “Customers notice the quick beep at the checkout, but they rarely think beyond that.” · “Now we can track what sells, spot problems quickly and order more accurately.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 17, parte 5, pregunta 31

| | |
|---|---|
| Qué mejora | Atribuye la preocupación al personal que de verdad la expresó, no a otro grupo del texto. |
| Pregunta publicada | Why were some staff and teachers doubtful about the first puzzle-room idea? |
| Pregunta propuesta | What concern did several museum staff express before the first trial? |
| Opciones publicadas | A. They thought the museum lacked enough objects to create a game<br>B. They feared the game would distract pupils from the historical material<br>C. They believed school groups would refuse to work together<br>D. They expected the puzzles to be too difficult for most pupils. |
| Opciones propuestas | A. The gallery did not contain enough objects to make a puzzle.<br>B. Pupils might hunt for answers without paying attention to the exhibits.<br>C. Teachers might spend most of the visit explaining the rules.<br>D. The activity might be too slow to fit into a school visit. |
| Clave actual | B |
| Clave propuesta | B |
| Cita que respalda la propuesta | “The museum was known for local history, not games, and several staff worried that pupils would spend the visit searching for codes instead of looking carefully at the objects.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 17, parte 7, pregunta 52

| | |
|---|---|
| Qué mejora | A cambia las preguntas que hace y D cambia lo que observa en las comidas. La propuesta pregunta por esto último, que es Owen. |
| Enunciado publicado | says the experience changed the questions they now ask when travelling?<br>A – Maya, food-tour participant<br>I had booked a food tour, but the guide emailed the night before to ask whether I would mind meeting at 5. |
| Enunciado propuesto | Who now pays more attention to the way people share meals when visiting another place? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | D |
| Clave propuesta | D |
| Cita que respalda la propuesta | D · Owen, family Sunday lunch · “Since then, when I travel, I pay more attention to how people eat together, not only to what is on the table.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 18, parte 7, pregunta 43

| | |
|---|---|
| Qué mejora | El coro y la banda cambiaron los dos quién elegía la música. Esta pregunta usa el resultado de asistencia después de cancelar el concierto. |
| Enunciado publicado | Who says participants became more confident once public performance stopped being the main goal? |
| Enunciado propuesto | Who says people started returning more regularly once the group dropped a planned performance? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | A |
| Clave propuesta | A |
| Cita que respalda la propuesta | A · Harpreet, neighbourhood choir organiser · “We eventually cancelled the concert and spent a term letting members choose what they wanted to sing.” · “Attendance improved immediately.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 18, parte 7, pregunta 46

| | |
|---|---|
| Qué mejora | Precisa que fue el comité del coro quien eligió las canciones antes de que el grupo decidiera. |
| Enunciado publicado | Who admits that the project originally tried to control the music too much? |
| Enunciado propuesto | Who describes a committee choosing the songs before the group had had a chance to decide what it wanted to sing? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | A |
| Clave propuesta | A |
| Cita que respalda la propuesta | A · Harpreet, neighbourhood choir organiser · “Our choir began with a list of songs chosen by the committee and a concert date already booked.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 19, parte 5, pregunta 32

| | |
|---|---|
| Qué mejora | Pasa a preguntar qué revela comparar grabaciones, no una idea más general del párrafo. |
| Pregunta publicada | Why does the writer say that no single sound tells a complete story? |
| Pregunta propuesta | What is the writer illustrating with the examples of day and night, storms and boat traffic? |
| Opciones publicadas | A. Marine sounds are too quiet to identify reliably<br>B. Most recordings contain several species at the same time<br>C. Researchers need patterns and context in order to interpret them<br>D. The microphones often fail to record human activity. |
| Opciones propuestas | A. Recordings are most useful if researchers can predict when the sea will be quiet.<br>B. Some sounds are useful only when researchers can identify the species making them.<br>C. Changes in what is heard can reveal patterns that individual sounds cannot show.<br>D. Researchers should record storms separately from periods of human activity. |
| Clave actual | C |
| Clave propuesta | C |
| Cita que respalda la propuesta | “The challenge is to identify patterns: what changes between day and night, what appears after a storm, or what disappears when boat traffic increases.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 19, parte 5, pregunta 33

| | |
|---|---|
| Qué mejora | Pasa a preguntar qué le hace el lugar al significado de un sonido. |
| Pregunta publicada | What surprised Moore about the main challenge of the work? |
| Pregunta propuesta | What does the example of an engine in a bay and near a harbour illustrate? |
| Opciones publicadas | A. The meaning of a sound depends heavily on where and when it occurs<br>B. Weather records are less reliable than she had expected<br>C. Harbours are quieter than protected coastal areas<br>D. Microphones are more easily damaged by sand than by storms. |
| Opciones propuestas | A. The same sound can carry different significance in different places.<br>B. A loud engine is easiest to identify when there are few other sounds.<br>C. Sound levels normally tell researchers how far away a boat is.<br>D. A harbour is usually the best place to collect data about boats. |
| Clave actual | A |
| Clave propuesta | A |
| Cita que respalda la propuesta | “A loud engine may be unusual in a protected bay but completely normal near a harbour.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 19, parte 7, pregunta 49

| | |
|---|---|
| Qué mejora | La publicada dice que Priya se apuntó para ahorrar dinero. Ella dice que se apuntó para ahorrar espacio y que luego conoció a los vecinos. |
| Enunciado publicado | Who found that a system designed to save money also created more social contact? |
| Enunciado propuesto | Who joined a borrowing scheme to save space and ended up getting to know neighbours? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | C |
| Clave propuesta | C |
| Cita que respalda la propuesta | C · Priya · “I originally joined to save space, but I now value the people too.” · “Members swap advice, and I have met neighbours I had never spoken to.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 20, parte 7, pregunta 52

| | |
|---|---|
| Qué mejora | El jardinero y el mecánico aprenden los dos con frases repetidas. La propuesta pide el ajuste del equipo, y solo Daniel lo dice. |
| Enunciado publicado | Who believes progress came from hearing the same useful language repeatedly in context?<br>A – Marta, community garden volunteer<br>I joined a neighbourhood garden because I wanted to meet people, not because I had a language plan. The first phrase I learned properly was basically “hold this here”, because somebody said it to me every Saturday while we tied plants to supports. I copied it long before I understood why the words were in that order. Gardening helped because people could point, demonstrate and repeat. If I did not know the word for a tool, someone simply showed me. After a few months I noticed that the same practical language had become automatic.<br>B – Owen, amateur football referee<br>Studying alone was easy to cancel. Refereeing local matches was different because other people depended on me. I had to learn how to give clear instructions before kick-off and explain decisions quickly. I started writing useful phrases on cards the night before a match. The pressure was real, but it was focused: nobody cared about perfect grammar if the message was clear and fair. That experience made me much less afraid of speaking.<br>C – Priya, local choir member<br>For the first few weeks I hardly spoke. I listened to the conductor, watched other singers and tried to understand jokes during breaks. The strange thing was that my listening improved long before I felt brave enough to join conversations. The choir includes teenagers, parents and retired people, so I hear very different voices and speeds. I also learned expressions connected with local songs and celebrations that never appeared in my textbook. That cultural connection is now one of my favourite parts.<br>D – Daniel, bicycle-repair co-operative<br>At the workshop, conversation happens while everybody is looking at the same problem. That removed a lot of pressure. If I used the wrong word, I could point at the brake cable and continue. I began to notice repeated phrases such as “try it again”, “a bit tighter” and “does that feel right?” Hearing them every week in nearly identical situations made them stick. The workshop did not make me fluent suddenly, but it taught me that successful communication can happen while language is still incomplete. |
| Enunciado propuesto | Who learnt repeated instructions about adjusting equipment by hearing them while people worked on the same kind of problem? |
| Secciones A–D | No cambian. Siguen siendo las cuatro personas del texto. |
| Clave actual | D |
| Clave propuesta | D |
| Cita que respalda la propuesta | D · Daniel, bicycle-repair co-operative · “I began to notice repeated phrases such as “try it again”, “a bit tighter” and “does that feel right?” Hearing them every week in nearly identical situations made them stick.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

### Parte 6 del examen 2 — el banco completo

Estas seis preguntas y la frase sobrante se revisan juntas. La clave de la 39 se adelanta a una rutina que el lector todavía no ha visto. En la 41, la frase sobrante y la clave dicen las dos que cuesta no reabrir el trabajo. Si se cambia una sola frase, otra puede encajar igual de bien en otro hueco.

La letra de cada hueco no cambia. Lo que cambia es el texto de esa letra. Las 6 preguntas están dentro de las 18 frases de repuesto y, por tanto, dentro de las 396. La frase sobrante no es una de las 440 preguntas.

#### Examen 2, parte 6, pregunta 37

| | |
|---|---|
| Letra | A |
| Frase publicada | I had tried countless combinations of activities, hoping one would finally ease the tiredness, but nothing seemed to work completely. |
| Frase propuesta | I would get to the end of an evening like that already wondering what I ought to try the next day. |
| Clave actual | A |
| Clave propuesta | A |
| Qué mejora | Antes, las tardes relajantes seguían agotando. Después, ninguna combinación de actividades arreglaba el cansancio. La frase nueva es esa consecuencia, no un adelanto. |
| Cita del borrador sobre el texto de hoy | Before · “Yet, despite all my best efforts, those evenings still felt exhausting rather than relaxing.”<br>After · “It was clear that no combination of relaxing activities could fix this constant tiredness.” |
| Decisión del equipo | ☐ Aprobar el banco completo · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 2, parte 6, pregunta 38

| | |
|---|---|
| Letra | C |
| Frase publicada | This made me think that the problem might require more than just tweaking my bedtime habits; perhaps I needed to rethink how I ended work altogether. |
| Frase propuesta | That at least meant I was no longer being interrupted by alerts as I tried to relax. |
| Clave actual | C |
| Clave propuesta | C |
| Qué mejora | Sigue al gesto de apagar las notificaciones y precede a la sensación de no haber cerrado el trabajo. |
| Cita del borrador sobre el texto de hoy | Before · “I tried turning off notifications and setting strict times to check work emails, hoping that cutting back on screen time would ease my mind.”<br>After · “But the nagging feeling of not having fully “logged off” from work haunted every attempt.” |
| Decisión del equipo | ☐ Aprobar el banco completo · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 2, parte 6, pregunta 39

| | |
|---|---|
| Letra | E |
| Frase publicada | It was surprising how a physical action like tidying my desk could make such a mental impact on my evening routine. |
| Frase propuesta | The note had stayed on the desk, but the job it represented seemed to have followed me into the rest of the flat. |
| Clave actual | E |
| Clave propuesta | E |
| Qué mejora | La clave publicada se adelanta a ordenar el escritorio, que el lector todavía no ha visto. La propuesta habla del límite borroso entre trabajo y casa. |
| Cita del borrador sobre el texto de hoy | Before · “I wasn’t really ending my workday at all; the boundary between work and home was simply blurred.”<br>After · “From that moment, I understood that my exhaustion was less about bedtime habits, and more about not closing the chapter on work.” |
| Decisión del equipo | ☐ Aprobar el banco completo · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 2, parte 6, pregunta 40

| | |
|---|---|
| Letra | D |
| Frase publicada | This simple ritual was not about productivity but about signalling to myself that the workday had finished and personal time had started. |
| Frase propuesta | With tomorrow’s first task written down, I no longer had to keep rehearsing it in my head in case I forgot it. |
| Clave actual | D |
| Clave propuesta | D |
| Qué mejora | Llega después de escribir la primera tarea del día siguiente y antes de la separación clara que eso produce. |
| Cita del borrador sobre el texto de hoy | Before · “Motivated by this insight, I introduced a straightforward end-of-work ritual: I would write down the first task for the next day, organise my workspace, and physically put away all work-related materials.”<br>After · “I found comfort in this clear separation, though it took some effort to stick to it consistently.” |
| Decisión del equipo | ☐ Aprobar el banco completo · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 2, parte 6, pregunta 41

| | |
|---|---|
| Letra | F |
| Frase publicada | Although these temptations challenged my new boundary, acknowledging them was part of adapting to this change. |
| Frase propuesta | One glance at the inbox could become ten minutes spent composing a reply I had never intended to send. |
| Clave actual | F |
| Clave propuesta | F |
| Qué mejora | La frase de sobra y la clave publicada decían las dos que costaba no reabrir el trabajo. La propuesta concreta en qué consiste ese desliz. |
| Cita del borrador sobre el texto de hoy | Before · “That tiny slip would pull me back into work mode, undoing the mental boundary I had tried to set.”<br>After · “Yet, recognising the pattern helped me resist these urges more effectively each time, and I grew more confident in protecting my evening space.” |
| Decisión del equipo | ☐ Aprobar el banco completo · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 2, parte 6, pregunta 42

| | |
|---|---|
| Letra | G |
| Frase publicada | While this change didn’t transform my sleep overnight, it shifted my evenings into a space where work no longer dominated my thoughts. |
| Frase propuesta | I began picking up a book because I wanted to know what happened next, rather than because reading was on my list. |
| Clave actual | G |
| Clave propuesta | G |
| Qué mejora | Cierra el paso de la tarde ocupada por el trabajo a un descanso elegido, que es la transición del párrafo final. |
| Cita del borrador sobre el texto de hoy | Before · “Evening time felt less dominated by work worries and more open for genuine relaxation.”<br>After · “This transition, although subtle, was enough to change my experience of after-hours completely.” |
| Decisión del equipo | ☐ Aprobar el banco completo · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 2, parte 6, frase sobrante

| | |
|---|---|
| Letra | B |
| Frase publicada | Despite the temptation to check the unfinished tasks, I gradually learned to avoid revisiting work, aware that it disturbed my peace. |
| Frase propuesta | The same desk had once been used for evening classes, when finishing work on time was rarely a problem. |
| Por qué no debe encajar en ningún hueco | Sirve de fondo para un texto sobre rutinas, pero no da la consecuencia práctica del hueco 38 ni responde a la tarea sin terminar del hueco 39. |
| Decisión del equipo | ☐ Aprobar con el banco · ☐ Mantener la versión actual · ☐ Revisar |

### Las otras 12 frases de repuesto

También están dentro de las 396. La letra no cambia. La frase nueva todavía no está en el pasaje.

#### Examen 5, parte 6, pregunta 40

| | |
|---|---|
| Letra | D |
| Frase publicada | As a result, people could spend more of their time on other responsibilities or on activities they actually enjoyed. |
| Frase propuesta | Once a machine could do the washing, that day was no longer tied to a single household task. |
| Clave actual | D |
| Clave propuesta | D |
| Qué mejora | Une el día entero que ocupaba lavar a mano con la consecuencia para las familias numerosas. |
| Cita del borrador sobre el texto de hoy | Before · “Washing clothes by hand was tiring, time-consuming work, and in many homes it occupied a full day every week.”<br>After · “This mattered especially in larger families, where the amount of washing could be overwhelming.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 5, parte 6, pregunta 41

| | |
|---|---|
| Letra | A |
| Frase publicada | Once scanners could read it quickly, paying for shopping became faster for customers and less stressful for staff. |
| Frase propuesta | The barcode let a scanner identify the product and find its price without either step being done by hand. |
| Clave actual | A |
| Clave propuesta | A |
| Qué mejora | El antecedente queda explícito: identificar el producto y calcular el precio, que antes se hacía a mano. |
| Cita del borrador sobre el texto de hoy | Before · “Shops had always needed a way to identify products and calculate prices, but doing this by hand was slow and often inaccurate.”<br>After · “It also made stock control easier, helping shops know what needed replacing before shelves became empty.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 5, parte 6, pregunta 42

| | |
|---|---|
| Letra | E |
| Frase publicada | Their value comes from being available exactly when a reminder, label or quick message is needed. |
| Frase propuesta | These removable notes put a reminder exactly where it was needed, without making it permanent. |
| Clave actual | E |
| Clave propuesta | E |
| Qué mejora | Define la nota que se pega y se quita sin daño, antes de decir que ahorra tiempo. |
| Cita del borrador sobre el texto de hoy | Before · “Instead, someone realised that a note which could be attached and removed without damage would be useful in offices, classrooms and kitchens.”<br>After · “Because they are so simple, we rarely notice how often they save us time.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 6, parte 6, pregunta 41

| | |
|---|---|
| Letra | E |
| Frase publicada | That is helpful only if professionals remain able to judge whether the results are accurate and relevant. |
| Frase propuesta | The trouble is that a plausible answer may be hardest to question when the reader knows least about the subject. |
| Clave actual | E |
| Clave propuesta | E |
| Qué mejora | Enlaza una respuesta que suena segura con la necesidad de enseñar al personal a cuestionarla. |
| Cita del borrador sobre el texto de hoy | Before · “AI tools are impressive, but they still make mistakes, and those mistakes can be hard to spot because the language they produce sounds confident.”<br>After · “For that reason, companies are increasingly training staff not just to use AI, but to question it carefully.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 7, parte 6, pregunta 39

| | |
|---|---|
| Letra | F |
| Frase publicada | Even punctuation has taken on new roles, with emojis and gifs helping to show feelings that plain text may hide. |
| Frase propuesta | A row of laughing emojis, for example, can show that a very short reply is meant as a joke. |
| Clave actual | F |
| Clave propuesta | F |
| Qué mejora | Da un ejemplo concreto del tono más relajado antes del contraste sobre si se escribe con menos cuidado. |
| Cita del borrador sobre el texto de hoy | Before · “Emails were once seen as quite formal, but messaging apps have encouraged shorter sentences, quicker exchanges and a more relaxed tone.”<br>After · “Although some critics worry that this makes writing less careful, others point out that people are actually writing far more often than previous generations did.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 7, parte 6, pregunta 40

| | |
|---|---|
| Letra | E |
| Frase publicada | The same group chat that keeps everyone informed, however, can make it almost impossible to escape constant updates. |
| Frase propuesta | A single thread may serve all these purposes for several people at once. |
| Clave actual | E |
| Clave propuesta | E |
| Qué mejora | Recoge los usos distintos del párrafo y prepara el contraste de que esos espacios también agotan. |
| Cita del borrador sobre el texto de hoy | Before · “Families use them to share news, sports teams organise lifts there, and groups of friends make plans without sending ten separate messages.”<br>After · “Yet these spaces can also be exhausting.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 10, parte 6, pregunta 38

| | |
|---|---|
| Letra | C |
| Frase publicada | Before that, many experts believed nothing could survive in such heat and darkness. |
| Frase propuesta | The first images of these vents contradicted what many researchers had expected to find in such heat and darkness. |
| Clave actual | C |
| Clave propuesta | C |
| Qué mejora | Pone una referencia temporal a las primeras imágenes, entre el agua caliente y las comunidades que viven sin luz. |
| Cita del borrador sobre el texto de hoy | Before · “These are cracks in the seabed where extremely hot water, rich in minerals, pours out from below the Earth's surface.”<br>After · “Yet around these dark openings, researchers discovered thick communities of tube worms, crabs and bacteria that were thriving without any sunlight at all.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 13, parte 6, pregunta 41

| | |
|---|---|
| Letra | E |
| Frase publicada | For example, a small amount added to a vegetable stir-fry or pasta dish can go much further. |
| Frase propuesta | Meat can then be used in smaller amounts, for instance to add flavour to a dish built around beans. |
| Clave actual | E |
| Clave propuesta | E |
| Qué mejora | Aclara el antecedente: legumbres y huevos permiten usar la carne con más cuidado, no dejarla del todo. |
| Cita del borrador sobre el texto de hoy | Before · “Beans, chickpeas and eggs provide protein at a much lower price, and they can still produce filling meals.”<br>After · “The point is not to give up meat completely, but to use it more carefully.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 14, parte 6, pregunta 38

| | |
|---|---|
| Letra | E |
| Frase publicada | This was especially true when a basic recipe turned out well and could easily be made a second time. |
| Frase propuesta | Successfully repeating one simple dish helped beginners feel that they could rely on their own judgement. |
| Clave actual | E |
| Clave propuesta | E |
| Qué mejora | Crea el antecedente de la confianza que el párrafo siguiente dice que permaneció. |
| Cita del borrador sobre el texto de hoy | Before · “During periods when people spent more time at home, many discovered that cooking could structure the day and provide a small sense of progress.”<br>After · “For some, that confidence remained even after life became busier again, and they continued to cook because they now felt capable rather than nervous.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 14, parte 6, pregunta 40

| | |
|---|---|
| Letra | B |
| Frase publicada | What matters to them is not producing perfect restaurant-style food but making something satisfying with ingredients they trust. |
| Frase propuesta | Greater control does not mean people expect to recreate the meals served in a restaurant. |
| Clave actual | B |
| Clave propuesta | B |
| Qué mejora | Separa controlar la sal, el azúcar y la ración de la idea de cocinar como en un restaurante. |
| Cita del borrador sobre el texto de hoy | Before · “At home, even simple cooking gives them more influence over salt, sugar and portion size.”<br>After · “Instead, they are aiming for meals that feel realistic on a weekday but still healthier than something bought in a hurry.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 14, parte 6, pregunta 41

| | |
|---|---|
| Letra | D |
| Frase publicada | Just as importantly, the finished meal often gives everyone a reason to sit down together at the same time. |
| Frase propuesta | Sharing the preparation gives people a chance to talk before anyone even sits down to eat. |
| Clave actual | D |
| Clave propuesta | D |
| Qué mejora | Conecta el párrafo en el que preparar la cena se ha vuelto una tarea compartida con la conversación que eso permite. |
| Cita del borrador sobre el texto de hoy | Before · “In some households, preparing dinner has become a shared task rather than one person’s responsibility.”<br>After · “It turns cooking into an activity with conversation and routine, rather than a lonely job that has to be finished as quickly as possible.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

#### Examen 18, parte 6, pregunta 38

| | |
|---|---|
| Letra | C |
| Frase publicada | The rest of the prototype went into a storage box and seemed finished with. |
| Frase propuesta | The rejected model was boxed up, but one part never made it into storage. |
| Clave actual | C |
| Clave propuesta | C |
| Qué mejora | Contrasta guardar el diseño abandonado con reutilizar una pieza, que es lo que hace el ingeniero después. |
| Cita del borrador sobre el texto de hoy | Before · “After several weeks, the team abandoned the design.”<br>After · “One engineer kept using the flexible joint from the stand to hold a light above his workbench.” |
| Decisión del equipo | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

## 4. Decisiones para la reunión

Las fichas de arriba llevan su propia casilla. Esta tabla solo ordena el orden de la reunión.

| Decisión | Dónde está el detalle | Decisión del equipo |
|---|---|---|
| Dejar publicada la corrección de pantalla de la Parte 5 | Sección 1. Falta la prueba con un alumno. | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |
| Publicar las 269 explicaciones de material ya revisado | Sección 2. No incluye las 83 del anexo. | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |
| Publicar las 83 explicaciones nuevas | Anexo de la sección 2, ficha por ficha. | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |
| Publicar las ocho correcciones, con el examen 20 parte 2 pregunta 14 en but / yet | Sección 2. | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |
| Sustituir las 44 preguntas de Reading cuya propuesta cambia el enunciado, las opciones o la clave | Sección 3. Incluye los dos cambios de clave. | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |
| Sustituir el banco completo de la Parte 6 del examen 2, frase sobrante incluida | Sección 3. | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |
| Sustituir las otras 12 frases de la Parte 6 | Sección 3. Van dentro de las 396 hasta que se aprueben. | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |
| Aplicar las seis correcciones de copia | Sección 3. | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |
| Revisar las cuatro burbujas guardadas del examen 1 | Sección 3. | ☐ Aprobar · ☐ Mantener la versión actual · ☐ Revisar |

Hasta que el equipo marque estas filas, no se publica el código, no se ejecuta el lote de las partes 1 a 4 y no se cambia ninguna pregunta de Reading.
