import type { CommunityTotals } from "@/lib/types/wrapped";
import { parseCsv } from "./csv";

function normalizeLabel(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function headerIndexes(headers: readonly string[], aliases: readonly string[]): number[] {
  const wanted = new Set(aliases.map((alias) => normalizeLabel(alias)));
  const indexes: number[] = [];
  headers.forEach((header, index) => {
    if (wanted.has(normalizeLabel(header))) {
      indexes.push(index);
    }
  });
  return indexes;
}

function firstFilled(row: readonly string[], indexes: readonly number[]): string {
  for (const index of indexes) {
    const value = row[index];
    if (value !== undefined && value.trim() !== "") {
      return value;
    }
  }
  return "";
}

function optionalText(raw: string): string | undefined {
  const trimmed = raw.trim();
  return trimmed === "" ? undefined : trimmed;
}

function rememberGear(
  gearTypes: Record<string, "shoe" | "bike">,
  name: string,
  kind: "shoe" | "bike",
): void {
  if (Object.hasOwn(gearTypes, name)) {
    return;
  }
  gearTypes[name] = kind;
}

export function readGearTypes(
  shoesCsv: string | undefined,
  bikesCsv: string | undefined,
): Record<string, "shoe" | "bike"> {
  const gearTypes: Record<string, "shoe" | "bike"> = {};

  if (shoesCsv !== undefined) {
    const rows = parseCsv(shoesCsv);
    const header = rows[0];
    if (header !== undefined) {
      const nameIndexes = headerIndexes(header, ["Shoe Name", "Nom des chaussures"]);
      const brandIndexes = headerIndexes(header, ["Shoe Brand", "Marque de chaussures"]);
      const modelIndexes = headerIndexes(header, ["Shoe Model", "Modèle de chaussures"]);
      for (const row of rows.slice(1)) {
        const name = optionalText(firstFilled(row, nameIndexes));
        const brand = optionalText(firstFilled(row, brandIndexes));
        const model = optionalText(firstFilled(row, modelIndexes));
        if (name === undefined) {
          continue;
        }
        rememberGear(gearTypes, name, "shoe");
        if (brand !== undefined && model !== undefined) {
          rememberGear(gearTypes, `${brand} ${model} ${name}`, "shoe");
        }
      }
    }
  }

  if (bikesCsv !== undefined) {
    const rows = parseCsv(bikesCsv);
    const header = rows[0];
    if (header !== undefined) {
      const nameIndexes = headerIndexes(header, ["Bike Name", "Nom du vélo"]);
      for (const row of rows.slice(1)) {
        const name = optionalText(firstFilled(row, nameIndexes));
        if (name === undefined) {
          continue;
        }
        rememberGear(gearTypes, name, "bike");
      }
    }
  }

  return gearTypes;
}

export function readCommunity(
  reactionsCsv: string | undefined,
  commentsCsv: string | undefined,
): CommunityTotals {
  let kudosGiven = 0;
  let likesGiven = 0;
  if (reactionsCsv !== undefined) {
    const rows = parseCsv(reactionsCsv);
    const header = rows[0];
    if (header !== undefined) {
      const typeIndexes = headerIndexes(header, ["Reaction Type", "Type de réaction"]);
      for (const row of rows.slice(1)) {
        const label = normalizeLabel(firstFilled(row, typeIndexes));
        if (label === "kudos") {
          kudosGiven += 1;
        } else if (label === "like" || label === "j aime") {
          likesGiven += 1;
        }
      }
    }
  }

  let commentsWritten = 0;
  if (commentsCsv !== undefined) {
    const rows = parseCsv(commentsCsv);
    for (const row of rows.slice(1)) {
      if (row.some((value) => value.trim() !== "")) {
        commentsWritten += 1;
      }
    }
  }

  return { kudosGiven, likesGiven, commentsWritten };
}
