const renderInlineBold = (line) => {
  const parts = String(line).split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-gray-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
};

const FormattedText = ({ text, className = "" }) => {
  const lines = String(text || "").split("\n");

  return (
    <div className={`space-y-1.5 ${className}`}>
      {lines.map((rawLine, index) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          return <div key={index} className="h-1.5" />;
        }

        if (/^[*-]\s+/.test(trimmed)) {
          const content = trimmed.replace(/^[*-]\s+/, "");
          return (
            <div key={index} className="flex items-start gap-2 pl-1">
              <span className="text-[#5a1a1a] mt-0.5">•</span>
              <span className="flex-1">{renderInlineBold(content)}</span>
            </div>
          );
        }

        return <p key={index}>{renderInlineBold(rawLine)}</p>;
      })}
    </div>
  );
};

export default FormattedText;
