"use client";

import React from "react";

interface SwapTextProps {
  text: string;
  className?: string;
}

export function SwapText({ text, className = "" }: SwapTextProps) {
  return (
    <span className={`swap-host ${className}`}>
      {text.split("").map((ch, i) => {
        const displayChar = ch === " " ? "\u00A0" : ch;
        return (
          <span
            key={`${i}-${ch}`}
            className="swap-char"
            style={{ "--i": i } as React.CSSProperties}
          >
            <span className="swap-char-face swap-char-face--front" aria-hidden="true">
              {displayChar}
            </span>
            <span className="swap-char-face swap-char-face--top" aria-hidden="true">
              {displayChar}
            </span>
          </span>
        );
      })}
      <span className="sr-only">{text}</span>
    </span>
  );
}
