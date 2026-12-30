import { expect, test } from "bun:test";
import { dailyProgramme } from "./src/lib/programme";

test("the five films change at midnight IST and repeat weekly", () => {
  const midnight = Date.parse("2026-12-30T00:00:00+05:30");
  expect(dailyProgramme(midnight - 1).untilMidnight).toBe(1);
  expect(dailyProgramme(midnight - 1).edition.day).toBe("Tuesday");
  expect(dailyProgramme(midnight).edition.day).toBe("Wednesday");
  const day = 86_400_000;
  const ids = new Set<number>();
  for (let i = 0; i < 7; i++) {
    const { edition, untilMidnight } = dailyProgramme(midnight + day * i);
    expect(untilMidnight).toBe(day);
    expect(edition.picks).toHaveLength(3);
    expect(edition.films).toHaveLength(2);
    for (const film of [...edition.picks, ...edition.films]) ids.add(film.id);
  }
  expect(ids.size).toBe(35);
  expect(dailyProgramme(midnight + day * 7).edition).toEqual(dailyProgramme(midnight).edition);
  const images = Array.from({ length: 14 }, (_, i) => dailyProgramme(midnight + i * day).artwork.image);
  expect(new Set(images).size).toBe(14);
  expect(dailyProgramme(midnight - 1).artwork.image).toBe(images[13]!);
});
