import type { CommunityTotals } from "@/lib/types/wrapped";
import { firstFilled, headerIndexes, normalizeLabel, optionalText, parseCsv } from "./csv";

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
        const shoeName = optionalText(firstFilled(row, nameIndexes));
        const brand = optionalText(firstFilled(row, brandIndexes));
        const model = optionalText(firstFilled(row, modelIndexes));
        const name = shoeName ?? optionalText(`${brand ?? ""} ${model ?? ""}`);
        if (name === undefined) {
          continue;
        }
        gearTypes[name] ??= "shoe";
        if (shoeName !== undefined && brand !== undefined && model !== undefined) {
          gearTypes[`${brand} ${model} ${shoeName}`] ??= "shoe";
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
        gearTypes[name] ??= "bike";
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
