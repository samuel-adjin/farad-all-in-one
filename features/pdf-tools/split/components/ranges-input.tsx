import { describeRange, type PageRange } from "../utils/parse-ranges";

type RangesInputProps = {
  value: string;
  onChange: (value: string) => void;
  pageCount: number;
  ranges: readonly PageRange[];
  error: string | null;
};

export function RangesInput({ value, onChange, pageCount, ranges, error }: RangesInputProps) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor="split-ranges" className="text-label font-medium">
        Pages to extract
      </label>
      <input
        id="split-ranges"
        className="h-10 w-full rounded-md border border-input bg-card px-3 font-mono text-body text-foreground aria-invalid:border-destructive"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={pageCount > 3 ? `1-3, ${pageCount}` : "1"}
        inputMode="text"
        autoComplete="off"
        spellCheck={false}
        aria-invalid={error ? true : undefined}
        aria-describedby="split-ranges-help"
      />
      <p id="split-ranges-help" className="m-0 text-body-sm" aria-live="polite">
        {error ? (
          <span className="text-destructive">{error}</span>
        ) : ranges.length > 0 ? (
          <span className="text-muted-foreground">
            {ranges.length === 1 ? "1 file" : `${ranges.length} files`}: pages {ranges.map(describeRange).join(", ")}
          </span>
        ) : (
          <span className="text-muted-foreground">
            Separate ranges with commas. Each range becomes its own PDF. “5-” means page 5 to the end.
          </span>
        )}
      </p>
    </div>
  );
}
