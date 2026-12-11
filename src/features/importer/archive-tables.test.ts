import { describe, expect, it } from "vitest";
import { readCommunity, readGearTypes } from "./archive-tables";

describe("readGearTypes", () => {
  it("matches English and French shoe names, including brand model name", () => {
    const shoes = [
      "Shoe Name,Shoe Brand,Shoe Model",
      "Daily,Acme,Flow",
      "Trail",
    ].join("\n");
    const french = [
      "Nom des chaussures,Marque de chaussures,Modèle de chaussures",
      "Quotidiennes,Marque,Modèle",
    ].join("\n");
    expect(readGearTypes(shoes, undefined)).toEqual({
      Daily: "shoe",
      "Acme Flow Daily": "shoe",
      Trail: "shoe",
    });
    expect(readGearTypes(french, undefined)).toEqual({
      Quotidiennes: "shoe",
      "Marque Modèle Quotidiennes": "shoe",
    });
  });

  it("reads bike names in English and French and keeps a shoe on a shared name", () => {
    const shoes = "Shoe Name\nShared\n";
    const bikes = "Bike Name\nRoad bike\nShared\n";
    const french = "Nom du vélo\nVélo ville\n";
    expect(readGearTypes(shoes, bikes)).toEqual({
      Shared: "shoe",
      "Road bike": "bike",
    });
    expect(readGearTypes(undefined, french)).toEqual({
      "Vélo ville": "bike",
    });
  });

  it("falls back to brand and model when the shoe name is empty", () => {
    const shoes = ["Shoe Name,Shoe Brand,Shoe Model", ",Acme,Flow", " ,Nike, Pegasus "].join(
      "\n",
    );
    expect(readGearTypes(shoes, undefined)).toEqual({
      "Acme Flow": "shoe",
      "Nike Pegasus": "shoe",
    });
  });

  it("returns an empty catalog when both files are missing", () => {
    expect(readGearTypes(undefined, undefined)).toEqual({});
  });
});

describe("readCommunity", () => {
  it("counts kudos and likes in English and French and ignores other reactions", () => {
    const english = ["Reaction Type", "Kudos", "Like", "Cheer", "KUDOS", ""].join("\n");
    const french = ["Type de réaction", "J'aime", "J’aime", "Kudos"].join("\n");
    expect(readCommunity(english, undefined)).toEqual({
      kudosGiven: 2,
      likesGiven: 1,
      commentsWritten: 0,
    });
    expect(readCommunity(french, undefined)).toEqual({
      kudosGiven: 1,
      likesGiven: 2,
      commentsWritten: 0,
    });
  });

  it("counts non-empty comment rows and tolerates missing files", () => {
    const comments = ["Comment", "Nice ride", "", "  ", "See you"].join("\n");
    expect(readCommunity(undefined, comments)).toEqual({
      kudosGiven: 0,
      likesGiven: 0,
      commentsWritten: 2,
    });
    expect(readCommunity(undefined, undefined)).toEqual({
      kudosGiven: 0,
      likesGiven: 0,
      commentsWritten: 0,
    });
    expect(readCommunity("Reaction Type\n", "Comment\n")).toEqual({
      kudosGiven: 0,
      likesGiven: 0,
      commentsWritten: 0,
    });
  });
});
