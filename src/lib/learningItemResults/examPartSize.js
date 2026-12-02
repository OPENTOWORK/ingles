/** Parts 1–3 have eight evaluated items. Part 4 has six. */
export function expectedExamPartItems(part) {
  const number = Number(part);
  if (number >= 1 && number <= 3) return 8;
  if (number === 4) return 6;
  return null;
}
