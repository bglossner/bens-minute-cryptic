interface SquareTextProps {
  text: string;
}

export function SquareText({ text }: SquareTextProps) {
  if (!text.includes('□')) {
    return <>{text}</>;
  }

  const parts = text.split('□');
  return (
    <>
      {parts.map((part, index) => (
        <span key={index}>
          {part}
          {index < parts.length - 1 && (
            <span
              aria-label="square"
              data-symbol="square"
              className="mx-[0.04em] inline-block h-[0.76em] w-[0.76em] translate-y-[-0.06em] rounded-[1px] border-[0.11em] border-current align-middle"
            >
              <span className="sr-only">□</span>
            </span>
          )}
        </span>
      ))}
    </>
  );
}
