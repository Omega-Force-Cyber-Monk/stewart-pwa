/**
 * Renders copy with previous prices struck through: "~$295~ $99" shows $295 crossed out, then $99.
 * The old price is hidden from assistive tech, which would otherwise read two prices in a row.
 */
export function PriceText({ text }: { text: string }) {
  return text.split(/~(\$\d+)~/).map((part, index) =>
    index % 2 === 1 ? (
      <s key={index} aria-hidden="true" className="opacity-60">
        {part}
      </s>
    ) : (
      part
    ),
  );
}
