import { ArrowLeftRight, LayoutGrid, X } from "lucide-react";
export const categories = [
  "الكل",
  "الصور",
  "PDF والمستندات",
  "الصوت والفيديو",
  "البيانات والأرشيف",
  "الذكاء الاصطناعي",
];
export const formats: [string, string, string, number][] = [
  ["JPG", "صورة مضغوطة", "#428bfd", 1],
  ["PNG", "صورة شفافة", "#24bc8a", 1],
  ["PDF", "مستند محمول", "#f54e5c", 2],
  ["WEBP", "صورة ويب", "#9870fa", 1],
  ["MP3", "ملف صوتي", "#f69b38", 3],
  ["ZIP", "ملف مضغوط", "#e5b337", 4],
  ["XLSX", "جدول بيانات", "#16af74", 4],
  ["WAV", "صوت نقي", "#eb639c", 3],
  ["CSV", "بيانات نصية", "#20b5cd", 4],
  ["JSON", "بيانات منظّمة", "#ef9158", 4],
  ["YAML", "ملف بيانات", "#9672ee", 4],
  ["ODS", "جدول مفتوح", "#42b581", 4],
  ["XLS", "جدول بيانات", "#18bc86", 4],
  ["SRT", "ترجمة فيديو", "#448cec", 3],
  ["VTT", "ترجمة ويب", "#e070b3", 3],
  ["دمج PDF", "عدة مستندات", "#fd6357", 2],
  ["تقسيم PDF", "نطاق الصفحات", "#f15b66", 2],
  ["دمج الصور", "أفقي أو رأسي", "#488ef5", 1],
  ["إزالة الخلفية", "يتطلب U²-Netp", "#9870fa", 5],
  ["رفع الدقة", "Real-ESRGAN", "#4ca1fa", 5],
  ["تفريغ صوتي", "Whisper tiny", "#ed708a", 5],
];
export function Paper({ name, color }: { name: string; color: string }) {
  return (
    <svg width="38" height="43" viewBox="0 0 40 46" aria-hidden="true">
      <path
        d="M5 5Q5 1 10 1H25L36 12V40Q36 45 31 45H10Q5 45 5 40Z"
        fill={color}
      />
      <path d="M25 1V9Q25 12 28 12H36" fill="#fff" opacity=".55" />
      <path
        d="M12 15H22M12 20H28"
        stroke="white"
        opacity=".64"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect x="0" y="25" width="36" height="15" rx="3" fill={color} />
      <rect y="25" width="36" height="15" rx="3" fill="black" opacity=".18" />
      <text
        x="18"
        y="36"
        fontFamily="Arial"
        textAnchor="middle"
        fill="white"
        fontWeight="900"
        fontSize="10"
      >
        {name.includes(" ") ? (name.includes("PDF") ? "PDF" : "✦") : name}
      </text>
    </svg>
  );
}
export function FolderArt() {
  return (
    <svg viewBox="0 0 210 116" width="196" aria-hidden="true">
      <defs>
        <linearGradient id="front" x2=".3" y2="1">
          <stop stopColor="#ffab54" />
          <stop offset="1" stopColor="#ff521d" />
        </linearGradient>
        <linearGradient id="back" x2="0" y2="1">
          <stop stopColor="#ff8234" />
          <stop offset="1" stopColor="#ae2b0b" />
        </linearGradient>
      </defs>
      <g stroke="#ff713d" fill="none" strokeWidth="2" strokeLinecap="round">
        <path d="M38 37h8m-4-4v8m115-23h8m-4-4v8M24 78h5m-2-3v6m150-20h8m-4-4v8" />
        <circle cx="60" cy="15" r="2" />
        <circle cx="167" cy="92" r="2" />
      </g>
      <path
        fill="url(#back)"
        d="M49 40Q48 31 57 31H82L94 41H144Q151 41 151 50L148 96Q148 104 140 104H67Q59 104 58 96Z"
      />
      <g transform="translate(70 24) rotate(-16)">
        <rect width="54" height="65" rx="6" fill="#a7b8d2" />
      </g>
      <g transform="translate(92 9) rotate(12)">
        <rect width="48" height="66" rx="6" fill="#f0f4ff" />
        <path
          stroke="#b2bfd6"
          strokeLinecap="round"
          strokeWidth="4"
          d="M9 12h15M9 22h30M9 32h24"
        />
      </g>
      <path
        d="M60 59Q60 51 68 51H153Q161 51 159 60L150 98Q149 105 141 105H68Q60 105 60 97Z"
        fill="url(#front)"
        stroke="#ff9655"
      />
      <path
        stroke="white"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M108 91V66m-10 10 10-10 10 10"
      />
    </svg>
  );
}
export function Wheel({
  s,
  tools,
  toggle,
  close,
  select,
  drop,
}: {
  s: any;
  tools: boolean;
  toggle: () => void;
  close: () => void;
  select: (x: string) => void;
  drop: (x: string, f: File[]) => void;
}) {
  const items = tools
    ? [
        "دمج PDF",
        "تقسيم PDF",
        "دمج الصور",
        "أدوات الصور",
        "أدوات PDF",
        "الإعدادات",
      ]
    : formats
        .slice(0, 8)
        .map((x) => x[0])
        .sort((a, b) => (s.auto ? (s.uses[b] || 0) - (s.uses[a] || 0) : 0));
  const size = Math.min(innerWidth - 32, innerHeight - 110, +s.size),
    r = size / 2,
    t = Math.min(size * 0.32, +s.thick),
    step = 360 / items.length;
  return (
    <div className="overlay wheel" onClick={close}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: size,
          height: size,
          position: "relative",
          animationDuration: s.speed + "s",
        }}
        className={"anim" + s.animation}
      >
        <svg width={size} height={size} style={{ overflow: "visible" }}>
          {items.map((item, i) => {
            const angle = i * step + Number(s.angle),
              a = (angle * Math.PI) / 180,
              x = r + Math.sin(a) * (r - t / 2),
              y = r - Math.cos(a) * (r - t / 2),
              color = s.shape === "بتلات" ? formats[i][2] : "#242c3c",
              sweep = step - s.gap;
            return (
              <g
                key={item}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && select(item)}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  drop(item, Array.from(e.dataTransfer.files));
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.currentTarget.classList.add("hot");
                }}
                onDragLeave={(e) => e.currentTarget.classList.remove("hot")}
                onClick={() => select(item)}
                fill={color}
              >
                {s.shape === "مربعات" ? (
                  <rect
                    x={x - t / 2}
                    y={y - t / 2}
                    width={t}
                    height={t}
                    rx={s.round}
                  />
                ) : (
                  <circle
                    cx={r}
                    cy={r}
                    r={r - t / 2}
                    fill="none"
                    stroke={color}
                    strokeWidth={t - 4}
                    pathLength="360"
                    strokeDasharray={`${sweep} ${360 - sweep}`}
                    transform={`rotate(${angle - 90 - sweep / 2} ${r} ${r})`}
                  />
                )}
                <text
                  x={x}
                  y={y + 5}
                  textAnchor="middle"
                  fill="white"
                  fontSize={Math.min(14, t / 5)}
                  pointerEvents="none"
                >
                  {item}
                </text>
              </g>
            );
          })}
        </svg>
        <button className="hub primary" onClick={toggle}>
          {tools ? <ArrowLeftRight /> : <LayoutGrid />}
          {tools ? "الصيغ" : "الأدوات"}
        </button>
      </div>
      <button onClick={close}>
        <X /> إغلاق · Esc
      </button>
    </div>
  );
}
