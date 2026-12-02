interface RoadSignGraphicProps {
  code: string;
  groupKey: string;
  size?: number;
}

export function RoadSignGraphic({ code, groupKey, size = 76 }: RoadSignGraphicProps) {
  // Priority special shapes
  if (code === "2.1" || code === "2.2") {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={code}>
        <g transform="translate(40 40) rotate(45)">
          <rect x="-26" y="-26" width="52" height="52" rx="4" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="-17" y="-17" width="34" height="34" rx="2" fill="#FACC15" stroke="#1E293B" strokeWidth="1.5" />
        </g>
        {code === "2.2" && (
          <line x1="16" y1="64" x2="64" y2="16" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
        )}
      </svg>
    );
  }

  if (code === "2.4") {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={code}>
        <polygon points="10,16 70,16 40,68" fill="#FFFFFF" stroke="#DC2626" strokeWidth="7" strokeLinejoin="round" />
      </svg>
    );
  }

  if (code === "2.5") {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={code}>
        <polygon points="26,8 54,8 72,26 72,54 54,72 26,72 8,54 8,26" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2.5" />
        <text x="40" y="45" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="800">STOP</text>
      </svg>
    );
  }

  if (code === "2.6") {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={code}>
        <circle cx="40" cy="40" r="31" fill="#FFFFFF" stroke="#DC2626" strokeWidth="7" />
        <path d="M30 54 V26 M30 26 L23 33 M30 26 L37 33" stroke="#DC2626" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M50 26 V54 M50 54 L43 47 M50 54 L57 47" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (code === "2.7") {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={code}>
        <rect x="10" y="10" width="60" height="60" rx="8" fill="#0284C7" stroke="#FFFFFF" strokeWidth="2.5" />
        <path d="M30 26 V54 M30 54 L23 47 M30 54 L37 47" stroke="#EF4444" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M50 54 V26 M50 26 L43 33 M50 26 L57 33" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  // Warning signs: Red-bordered white triangle with authentic pictograms
  if (groupKey === "warning") {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={code}>
        <polygon points="40,10 72,66 8,66" fill="#FFFFFF" stroke="#DC2626" strokeWidth="6.5" strokeLinejoin="round" />
        {code === "1.1" ? (
          <g stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round">
            <line x1="25" y1="54" x2="55" y2="54" />
            <line x1="31" y1="45" x2="31" y2="58" />
            <line x1="40" y1="45" x2="40" y2="58" />
            <line x1="49" y1="45" x2="49" y2="58" />
          </g>
        ) : code === "1.2" ? (
          <g fill="#0F172A">
            <rect x="30" y="45" width="20" height="10" rx="2" />
            <circle cx="34" cy="57" r="2.5" />
            <circle cx="46" cy="57" r="2.5" />
            <path d="M38 41 C40 36 44 36 46 33" stroke="#0F172A" strokeWidth="2" fill="none" />
          </g>
        ) : code === "1.6" ? (
          <path d="M30 40 L50 58 M50 40 L30 58" stroke="#0F172A" strokeWidth="4.5" strokeLinecap="round" />
        ) : code === "1.7" ? (
          <circle cx="40" cy="49" r="10" fill="none" stroke="#0F172A" strokeWidth="3.5" strokeDasharray="14 6" />
        ) : code === "1.8" ? (
          <g>
            <rect x="35" y="34" width="10" height="24" rx="3" fill="#1E293B" />
            <circle cx="40" cy="39" r="2.5" fill="#EF4444" />
            <circle cx="40" cy="46" r="2.5" fill="#F59E0B" />
            <circle cx="40" cy="53" r="2.5" fill="#10B981" />
          </g>
        ) : code === "1.11.1" ? (
          <path d="M34 58 V45 C34 40 38 38 46 38 M46 38 L41 33 M46 38 L41 43" fill="none" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        ) : code === "1.15" ? (
          <path d="M32 36 Q38 44 33 50 Q28 55 34 60 M48 36 Q42 44 47 50 Q52 55 46 60" fill="none" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
        ) : code === "1.22" || code === "1.23" ? (
          <g fill="#0F172A">
            <circle cx="40" cy="37" r="3.5" />
            <path d="M40 42 V52 M40 44 L34 49 M40 44 L46 49 M40 52 L35 60 M40 52 L45 60" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
          </g>
        ) : (
          <text x="40" y="55" textAnchor="middle" fill="#0F172A" fontSize="13" fontWeight="800">{code}</text>
        )}
      </svg>
    );
  }

  // Prohibitory signs
  if (groupKey === "prohibitory") {
    if (code === "3.1") {
      return (
        <svg width={size} height={size} viewBox="0 0 80 80" aria-label={code}>
          <circle cx="40" cy="40" r="32" fill="#DC2626" />
          <rect x="18" y="34" width="44" height="12" rx="2" fill="#FFFFFF" />
        </svg>
      );
    }
    if (code === "3.31" || code === "3.21") {
      return (
        <svg width={size} height={size} viewBox="0 0 80 80" aria-label={code}>
          <circle cx="40" cy="40" r="32" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3" />
          <line x1="18" y1="62" x2="62" y2="18" stroke="#1E293B" strokeWidth="6" strokeLinecap="round" />
          <text x="40" y="45" textAnchor="middle" fill="#0F172A" fontSize="12" fontWeight="800">{code}</text>
        </svg>
      );
    }
    if (code === "3.27" || code === "3.28") {
      return (
        <svg width={size} height={size} viewBox="0 0 80 80" aria-label={code}>
          <circle cx="40" cy="40" r="31" fill="#0284C7" stroke="#DC2626" strokeWidth="7" />
          <line x1="20" y1="60" x2="60" y2="20" stroke="#DC2626" strokeWidth="6" strokeLinecap="round" />
          {code === "3.27" && (
            <line x1="20" y1="20" x2="60" y2="60" stroke="#DC2626" strokeWidth="6" strokeLinecap="round" />
          )}
        </svg>
      );
    }
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={code}>
        <circle cx="40" cy="40" r="31" fill="#FFFFFF" stroke="#DC2626" strokeWidth="7" />
        {code === "3.24" ? (
          <text x="40" y="47" textAnchor="middle" fill="#0F172A" fontSize="22" fontWeight="900">60</text>
        ) : code === "3.20" ? (
          <g>
            <rect x="22" y="34" width="14" height="12" rx="3" fill="#DC2626" />
            <rect x="44" y="34" width="14" height="12" rx="3" fill="#0F172A" />
          </g>
        ) : code === "3.18.1" ? (
          <g>
            <path d="M30 52 V36 H48 M48 36 L42 30 M48 36 L42 42" fill="none" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="20" y1="60" x2="60" y2="20" stroke="#DC2626" strokeWidth="5" strokeLinecap="round" />
          </g>
        ) : code === "3.18.2" ? (
          <g>
            <path d="M50 52 V36 H32 M32 36 L38 30 M32 36 L38 42" fill="none" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="20" y1="60" x2="60" y2="20" stroke="#DC2626" strokeWidth="5" strokeLinecap="round" />
          </g>
        ) : code === "3.19" ? (
          <g>
            <path d="M48 54 V34 C48 26 32 26 32 34 V48 M32 48 L27 42 M32 48 L37 42" fill="none" stroke="#0F172A" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="20" y1="60" x2="60" y2="20" stroke="#DC2626" strokeWidth="5" strokeLinecap="round" />
          </g>
        ) : (
          <text x="40" y="45" textAnchor="middle" fill="#0F172A" fontSize="13" fontWeight="800">{code}</text>
        )}
      </svg>
    );
  }

  // Mandatory signs
  if (groupKey === "mandatory") {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={code}>
        <circle cx="40" cy="40" r="32" fill="#0284C7" stroke="#FFFFFF" strokeWidth="2.5" />
        {code === "4.1.1" ? (
          <path d="M40 58 V24 M40 24 L29 35 M40 24 L51 35" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        ) : code === "4.1.2" ? (
          <path d="M22 40 H56 M56 40 L45 29 M56 40 L45 51" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        ) : code === "4.3" ? (
          <circle cx="40" cy="40" r="14" fill="none" stroke="#FFFFFF" strokeWidth="4.5" strokeDasharray="20 8" />
        ) : (
          <text x="40" y="45" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="800">{code}</text>
        )}
      </svg>
    );
  }

  // Information & Service signs
  if (groupKey === "information" || groupKey === "service") {
    const bg = code === "5.1" ? "#059669" : "#0284C7";
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={code}>
        <rect x="10" y="10" width="60" height="60" rx="10" fill={bg} stroke="#FFFFFF" strokeWidth="2.5" />
        {code === "5.15" ? (
          <text x="40" y="52" textAnchor="middle" fill="#FFFFFF" fontSize="34" fontWeight="900">P</text>
        ) : code === "5.5" ? (
          <path d="M40 58 V22 M40 22 L28 34 M40 22 L52 34" stroke="#FFFFFF" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
        ) : code === "6.1" ? (
          <path d="M40 24 V56 M24 40 H56" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" />
        ) : (
          <text x="40" y="45" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="800">{code}</text>
        )}
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 80 80" aria-label={code}>
      <rect x="8" y="20" width="64" height="40" rx="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3.5" />
      <text x="40" y="45" textAnchor="middle" fill="#0F172A" fontSize="14" fontWeight="800">{code}</text>
    </svg>
  );
}
