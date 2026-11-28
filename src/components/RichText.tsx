import React from 'react';

interface RichTextProps {
  text?: string;
}

const TOKEN_REGEX = /(\[b\][\s\S]*?\[\/b\]|\[i\][\s\S]*?\[\/i\]|\[u\][\s\S]*?\[\/u\])/gi;

export const RichText: React.FC<RichTextProps> = ({ text = '' }) => {
  if (!text) return null;
  const parts = String(text).split(TOKEN_REGEX);

  return (
    <>
      {parts.map((part, idx) => {
        if (/^\[b\][\s\S]*\[\/b\]$/i.test(part)) {
          return (
            <strong key={idx} className="font-bold">
              {part.slice(3, -4)}
            </strong>
          );
        }
        if (/^\[i\][\s\S]*\[\/i\]$/i.test(part)) {
          return (
            <em key={idx} className="italic">
              {part.slice(3, -4)}
            </em>
          );
        }
        if (/^\[u\][\s\S]*\[\/u\]$/i.test(part)) {
          return (
            <span key={idx} className="underline decoration-2 underline-offset-2">
              {part.slice(3, -4)}
            </span>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
};
