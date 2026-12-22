/**
 * The GSM 03.38 basic character set. A message made only of these characters is encoded on 7 bits: 160 characters
 * fit in one SMS. A single character outside it (« ê », a no-break space, a typographic apostrophe…) switches the
 * whole message to UCS-2, 70 characters per segment, which triples the cost of a code message (docs/12). The
 * extension table (€, [, ], {, }, ~, ^, |, \) counts double and is left out on purpose.
 */
const GSM7_BASIC =
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";

/** Characters in one single-segment SMS of the basic GSM alphabet. */
export const SMS_SINGLE_SEGMENT_LENGTH = 160;

export function isGsm7Basic(text: string): boolean {
  for (const character of text) {
    if (!GSM7_BASIC.includes(character)) return false;
  }
  return true;
}

/** True when the text goes out as exactly one SMS. */
export function fitsInOneSms(text: string): boolean {
  // Every basic GSM character is a single UTF-16 unit, so length counts characters once the alphabet is checked.
  return isGsm7Basic(text) && text.length <= SMS_SINGLE_SEGMENT_LENGTH;
}
