export type CypherType = "CAESAR" | "REVERSE" | "A1Z26";

/**
 * Encrypts a club word/phrase using one of 3 classic cyphers
 * and returns the encrypted text + a clue hint for Clue #2.
 */
export function encryptClubWord(
  word: string,
  cypherType: CypherType
): { encryptedText: string; cypherHint: string } {
  const upper = word.trim().toUpperCase();

  if (cypherType === "CAESAR") {
    const shift = Math.floor(Math.random() * 5) + 3; // +3 to +7
    const encryptedText = upper.replace(/[A-Z]/g, (ch) => {
      const code = ch.charCodeAt(0) - 65;
      return String.fromCharCode(((code + shift) % 26) + 65);
    });
    return {
      encryptedText,
      cypherHint: `Caesar Shift (+${shift} letters forward)`,
    };
  }

  if (cypherType === "REVERSE") {
    const encryptedText = upper.split("").reverse().join("");
    return {
      encryptedText,
      cypherHint: "Mirror / Reverse text (read from right to left)",
    };
  }

  // A1Z26
  const encryptedText = upper
    .split(" ")
    .map((part) =>
      part
        .split("")
        .map((ch) => {
          const code = ch.charCodeAt(0);
          if (code >= 65 && code <= 90) return String(code - 64);
          return ch;
        })
        .join("-")
    )
    .join(" / ");

  return {
    encryptedText,
    cypherHint: "Numeric alphabet code (A=1, B=2 ... Z=26, / = space)",
  };
}

export function buildRansomwareClue(
  cypherType: string,
  cypherHint: string,
  plainWord: string,
  cluesUsed: number
): string[] {
  const clues: string[] = [];
  if (cluesUsed >= 1) {
    clues.push(`Clue 1 (Cypher): ${cypherType}`);
  }
  if (cluesUsed >= 2) {
    clues.push(`Clue 2 (Key): ${cypherHint}`);
  }
  if (cluesUsed >= 3) {
    const clean = plainWord.trim().toUpperCase();
    const masked =
      clean.length <= 2
        ? clean
        : `${clean[0]}${" _ ".repeat(Math.max(1, clean.length - 2))}${clean[clean.length - 1]}`;
    clues.push(`Clue 3 (Pattern): ${masked} (${clean.length} chars)`);
  }
  return clues;
}
