/// <reference types="vite/client" />
import { useEffect, useRef, useState } from "react";
import {
  Menu,
  ArrowLeftRight,
  Plus,
  Settings,
  Rocket,
  ShieldCheck,
  UserRound,
  Phone,
  FilePlus2,
  Aperture,
  Files,
  Images,
  FolderSync,
  Trash2,
  ListChecks,
  LayoutGrid,
  Search,
  ChevronLeft,
  ChevronDown,
  Pause,
  Square,
  Play,
  FolderOpen,
  Eye,
  Download,
  Undo2,
  X,
  CheckCircle2,
  HardDrive,
  History,
  SlidersHorizontal,
  FolderPlus,
  ArrowUp,
  ArrowDown,
  LockKeyhole,
  CircleHelp,
  FileCheck2,
  Layers,
  RotateCcw,
} from "lucide-react";
import { categories, formats, Paper, FolderArt, Wheel } from "./visual";
import Convert from "./convert?worker&inline";
import "@fontsource-variable/cairo";
const host = (window as any).chrome?.webview;
const defaults = {
  color: "#FF5522",
  motion: "ناعمة",
  key: "Ctrl",
  shape: "حلقة",
  size: 390,
  thick: 90,
  round: 16,
  gap: 3,
  angle: 0,
  animation: 1,
  speed: 1,
  auto: true,
  uses: {} as Record<string, number>,
};
const init = {
  width: "",
  height: "",
  angle: 0,
  quality: 92,
  kb: "",
  cut: 0,
  range: "",
  count: 4,
  margin: 20,
  landscape: false,
  text: "",
};
const pics = ["JPG", "PNG", "WEBP", "PDF", "ZIP"],
  data = ["CSV", "JSON", "XLSX", "XLS", "ODS", "YAML"],
  ext = (f: File) => f.name.split(".").pop()!.toUpperCase();
function choices(f: File) {
  let e = ext(f),
    a = /^(HEIC|HEIF|JPEG|JPG|PNG|WEBP|AVIF|BMP|GIF|SVG|ICO)$/.test(e)
      ? pics
      : e === "PDF"
        ? ["PDF", "ZIP"]
        : data.includes(e) || e === "YML"
          ? [...data, "ZIP"]
          : /^(MP3|M4A|WAV|OGG|MP4|WEBM|AAC|FLAC|MOV)$/.test(e)
            ? ["MP3", "WAV", "ZIP"]
            : ["SRT", "VTT"].includes(e)
              ? ["SRT", "VTT", "ZIP"]
              : ["ZIP"];
  return [...a].sort(
    (a, b) => Number(a === e && a !== "PDF") - Number(b === e && b !== "PDF"),
  );
}
const size = (n: number) =>
  n >= 1048576
    ? (n / 1048576).toFixed(2) + " MB"
    : n >= 1024
      ? (n / 1024).toFixed(1) + " KB"
      : n + " B";
type Row = {
  id: number;
  file: File;
  to: string;
  status: string;
  p: number;
  url?: string;
  name?: string;
};
let uid = 0;
const install = "تنزيل تطبيق Windows",
  archive = "أدوات ZIP",
  pdf = "أدوات PDF والدمج",
  image = "أدوات الصور الذكية",
  setting = "الإعدادات",
  watch = "مراقبة مجلد",
  history = "سجل التحويلات",
  addTitle = "إضافة ملفات / مجلد",
  dial = "تخصيص القائمة الدائرية",
  help = "حول التطبيق",
  drawer = "القائمة الرئيسية",
  preview = "معاينة",
  ai = "أدوات الذكاء الاصطناعي";
const pdfOps = {
  merge: "دمج PDF",
  split: "تقسيم PDF",
  number: "ترقيم الصفحات",
  mark: "علامة مائية",
  compress: "إعادة ضغط البنية",
};
const imgOps = {
  edit: "ضبط الصور",
  horizontal: "دمج أفقي",
  vertical: "دمج رأسي",
  a4: "صفحات A4",
};
function Preview({ f, url }: { f: File; url?: string }) {
  const [src, set] = useState("");
  useEffect(() => {
    const u = URL.createObjectURL(f);
    set(u);
    return () => URL.revokeObjectURL(u);
  }, [f]);
  return (
    <>
      <p dir="auto">
        {f.name} · {size(f.size)}
      </p>
      {f.type.startsWith("image/") ? (
        <div className="pre">
          <img src={src} />
          {url && <img src={url} />}
        </div>
      ) : f.type.startsWith("audio/") ? (
        <audio controls src={src} />
      ) : f.type.startsWith("video/") ? (
        <video controls src={src} />
      ) : ext(f) === "PDF" ? (
        <iframe src={src} />
      ) : (
        <p>لا تتوفّر معاينة مرئية لهذه الصيغة.</p>
      )}
    </>
  );
}
export default function App() {
  const [rows, setRows] = useState<Row[]>([]),
    [modal, open] = useState(""),
    [target, setTarget] = useState(""),
    [query, search] = useState(""),
    [cat, category] = useState(0),
    [wheel, showWheel] = useState(false),
    [tools, toggle] = useState(false),
    [drag, hover] = useState(false),
    [toast, notify] = useState(""),
    [s, save] = useState<typeof defaults>(() => ({
      ...defaults,
      ...JSON.parse(localStorage.algSettings || "{}"),
    })),
    [opt, options] = useState(init),
    [log, logs] = useState<string[]>(() =>
      JSON.parse(localStorage.algHistory || "[]"),
    ),
    [busy, work] = useState(false),
    [paused, pause] = useState(false),
    [op, operation] = useState(""),
    [view, setView] = useState<Row>(),
    [seconds, tick] = useState(sessionStorage.started ? 0 : 5),
    [watching, watched] = useState(""),
    [want, wanted] = useState(""),
    [index, page] = useState(0);
  const picker = useRef<HTMLInputElement>(null),
    folder = useRef<HTMLInputElement>(null),
    tabs = useRef<HTMLDivElement>(null),
    worker = useRef<Worker | null>(null),
    job = useRef(0),
    halt = useRef(false),
    rejectJob = useRef<() => void>(() => {}),
    toastTimer = useRef(0),
    dialog = useRef<HTMLDialogElement>(null);
  const patch = (v: Partial<typeof s>) => save((old) => ({ ...old, ...v })),
    change = (id: number, v: Partial<Row>) =>
      setRows((a) => a.map((x) => (x.id === id ? { ...x, ...v } : x)));
  function message(text: string) {
    notify(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => notify(""), 4200);
  }
  useEffect(() => {
    sessionStorage.started = "1";
    if (!seconds) return;
    const t = setTimeout(() => tick(seconds - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);
  useEffect(() => {
    localStorage.algSettings = JSON.stringify(s);
    document.documentElement.style.setProperty("--accent", s.color);
    document.body.dataset.motion = s.motion;
  }, [s]);
  useEffect(() => {
    localStorage.algHistory = JSON.stringify(log);
  }, [log]);
  useEffect(() => {
    if (modal && !wheel) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal, wheel]);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.key === "Escape") {
        showWheel(false);
        hover(false);
      }
      if (wheel && e.key === "Tab") {
        e.preventDefault();
        toggle((t) => !t);
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [wheel]);
  useEffect(() => {
    function receive(e: any) {
      if (e.data.folder !== undefined) watched(e.data.folder);
      if (e.data.message) message(e.data.message);
    }
    host?.addEventListener("message", receive);
    return () => host?.removeEventListener("message", receive);
  }, []);
  function pick(to = "", dir = false) {
    wanted(to);
    (dir ? folder : picker).current?.click();
  }
  function add(files: File[], to = target) {
    if (!files.length || busy) return;
    let skip = 0;
    const list = files.map((file) => {
      const a = choices(file);
      if (to && !a.includes(to)) skip++;
      return {
        id: ++uid,
        file,
        to: a.includes(to) ? to : a[0],
        status: "جاهز",
        p: 0,
      };
    });
    setRows((a) => [...a, ...list]);
    if (skip) message("اختيرت صيغة متوافقة للملفات التي لا تدعم " + to);
    if (modal === addTitle) open("");
    hover(false);
    tick(0);
  }
  function reset(x: Row, to = x.to) {
    if (x.url) URL.revokeObjectURL(x.url);
    return { ...x, url: undefined, name: undefined, to, p: 0, status: "جاهز" };
  }
  function apply(to: string) {
    setTarget(to);
    if (!rows.length) return;
    setRows((a) =>
      a.map((x) => (choices(x.file).includes(to) ? reset(x, to) : x)),
    );
    if (to) message("تم تطبيق " + to + " على الملفات المتوافقة");
  }
  function choose(name: string, files?: File[]) {
    showWheel(false);
    if (busy) return;
    if (name === "ZIP" && !files) {
      open(archive);
      return;
    }
    const fmt = formats.find((x) => x[0] === name);
    if (fmt && fmt[3] !== 5 && !name.includes(" ")) {
      if (files) add(files, name);
      else if (rows.length) apply(name);
      else pick(name);
      return;
    }
    if (files) add(files);
    operation(
      name === "تقسيم PDF" ? "split" : name === "دمج الصور" ? "horizontal" : "",
    );
    open(
      fmt?.[3] === 5
        ? ai
        : name.includes("PDF")
          ? pdf
          : name.includes("الصور")
            ? image
            : name,
    );
  }
  function extract(file: File) {
    open("");
    work(true);
    const w = (worker.current = new Convert());
    const finish = (list?: File[]) => {
      w.terminate();
      work(false);
      if (list?.length) {
        add(list, "");
        message(`أضيف ${list.length} ملف إلى الطابور`);
      } else message("الأرشيف فارغ أو غير مدعوم أو تجاوز حدود الاستخراج");
    };
    w.onmessage = ({ data }) => {
      if (typeof data !== "number")
        finish(Array.isArray(data) ? data : undefined);
    };
    w.onerror = () => finish();
    w.postMessage({ files: [file], op: "extract" });
  }
  function cancel() {
    job.current++;
    worker.current?.terminate();
    rejectJob.current();
    work(false);
    halt.current = false;
    pause(false);
    setRows((a) => a.map((x) => (x.status === "جارٍ" ? reset(x) : x)));
    message("أُلغي التحويل");
  }
  async function run(mode = "", queue = rows.filter((x) => !x.url)) {
    if (busy) return;
    if (!queue.length) {
      if (!rows.length) open(addTitle);
      else message("لا توجد ملفات بانتظار التحويل");
      return;
    }
    const group = ["merge", "vertical", "horizontal", "a4", "archive"].includes(
      mode,
    );
    if (group && queue.length < 2 && mode !== "a4") {
      message("أضف ملفين على الأقل للدمج");
      return;
    }
    open("");
    work(true);
    const token = ++job.current;
    let ok = 0,
      fail = 0;
    for (const row of group ? queue.slice(0, 1) : queue) {
      while (halt.current && job.current === token)
        await new Promise((r) => setTimeout(r, 150));
      if (job.current !== token) return;
      const file = row.file,
        id = row.id,
        to =
          mode === "singlezip" || mode === "archive" || mode === "split"
            ? "ZIP"
            : mode in pdfOps || mode === "a4"
              ? "PDF"
              : mode === "vertical" || mode === "horizontal"
                ? "PNG"
                : mode === "edit" && !pics.slice(0, 3).includes(row.to)
                  ? "JPG"
                  : row.to;
      change(id, { ...reset(row, to), status: "جارٍ", p: 5 });
      try {
        let pcm: Int16Array[] | undefined, bitmap: ImageBitmap | undefined;
        if (to === "WAV" || to === "MP3") {
          const ctx = new OfflineAudioContext(2, 1, 44100),
            audio = await ctx.decodeAudioData(await file.arrayBuffer());
          pcm = Array.from(
            { length: Math.min(2, audio.numberOfChannels) },
            (_, i) =>
              Int16Array.from(
                audio.getChannelData(i),
                (v) => Math.max(-1, Math.min(1, v)) * 32767,
              ),
          );
        }
        if (ext(file) === "SVG" && to !== "ZIP" && !group) {
          const el = new Image();
          el.src = URL.createObjectURL(file);
          try {
            await el.decode();
            const c = document.createElement("canvas");
            c.width = el.naturalWidth;
            c.height = el.naturalHeight;
            c.getContext("2d")!.drawImage(el, 0, 0);
            bitmap = await createImageBitmap(c);
          } finally {
            URL.revokeObjectURL(el.src);
          }
        }
        if (job.current !== token) return;
        const result = await new Promise<Blob>((resolve, reject) => {
          const w = (worker.current = new Convert());
          rejectJob.current = reject;
          w.onerror = reject;
          w.onmessage = ({ data }) => {
            if (typeof data === "number") change(id, { p: data });
            else if (data instanceof Blob) resolve(data);
            else reject();
          };
          w.postMessage({
            files: group ? queue.map((x) => x.file) : [file],
            to,
            op: mode,
            opt,
            pcm,
            bitmap,
          });
        });
        if (job.current !== token) return;
        const name =
            (group ? "ALG-merged" : file.name.replace(/\.[^.]+$/, "")) +
            "." +
            to.toLowerCase(),
          url = URL.createObjectURL(result);
        change(id, { status: "مكتمل", url, name, p: 100 });
        logs((a) =>
          [`${file.name} → ${name} · ${size(result.size)}`, ...a].slice(0, 100),
        );
        save((a) => ({
          ...a,
          uses: { ...a.uses, [to]: (a.uses[to] || 0) + 1 },
        }));
        ok++;
        const a = document.createElement("a");
        a.download = name;
        a.href = url;
        a.click();
      } catch {
        if (job.current !== token) return;
        fail++;
        change(id, { status: "فشل", p: 0 });
      } finally {
        if (token === job.current) worker.current?.terminate();
      }
    }
    if (job.current !== token) return;
    work(false);
    pause(false);
    halt.current = false;
    message(
      fail
        ? `نجح ${ok} · تعذّر تحويل ${fail}، تحقّق من الملفات والخيارات`
        : `اكتمل التحويل · ${ok} — النتائج متاحة للتنزيل`,
    );
  }
  const active = rows.find((x) => x.status === "جارٍ"),
    done = rows.filter((x) => x.url).length,
    total = rows.reduce((a, b) => a + b.file.size, 0),
    list = formats.filter(
      ([name, desc, , c]) =>
        (!cat || cat === c) &&
        (name + " " + desc).toLowerCase().includes(query.trim().toLowerCase()),
    ),
    filtered = rows.filter((x) =>
      modal === pdf ? ext(x.file) === "PDF" : choices(x.file).includes("PNG"),
    ),
    current = op || (modal === pdf ? "merge" : "edit");
  function move(x: Row, j: number) {
    let arr = [...rows],
      a = arr.indexOf(x),
      b = arr.indexOf(filtered[j]);
    if (b < 0) return;
    [arr[a], arr[b]] = [arr[b], arr[a]];
    setRows(arr);
  }
  function tab(i: number) {
    category(i);
    page(0);
    tabs.current?.children[i]?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
  }
  function field(key: keyof typeof init, label: string, min = 0, max = 20000) {
    return (
      <label>
        {label}
        <input
          type="number"
          min={min}
          max={max}
          value={String(opt[key])}
          placeholder="تلقائي"
          onChange={(e) =>
            options({
              ...opt,
              [key]:
                e.target.value === ""
                  ? ""
                  : Math.min(max, Math.max(min, +e.target.value)),
            })
          }
        />
      </label>
    );
  }
  function select(key: keyof typeof s, label: string, values: string[]) {
    return (
      <label>
        {label}
        <select
          value={String(s[key])}
          onChange={(e) => patch({ [key]: e.target.value })}
        >
          {values.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <div
      className="app"
      onDragOver={(e) => {
        e.preventDefault();
        if (busy || modal) return;
        hover(true);
        if (
          s.key === "Ctrl" ? e.ctrlKey : s.key === "Alt" ? e.altKey : e.shiftKey
        )
          showWheel(true);
      }}
      onDragLeave={(e) => {
        if (!e.relatedTarget) {
          hover(false);
          if (drag) showWheel(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        hover(false);
        if (!wheel) add(Array.from(e.dataTransfer.files));
        showWheel(false);
      }}
    >
      <input
        hidden
        ref={picker}
        type="file"
        multiple
        onChange={(e) => {
          add(Array.from(e.target.files || []), want || target);
          e.target.value = "";
        }}
      />
      <input
        hidden
        type="file"
        ref={folder}
        {...{ webkitdirectory: "" }}
        multiple
        onChange={(e) => {
          add(Array.from(e.target.files || []));
          e.target.value = "";
        }}
      />
      {host && seconds > 0 && (
        <div className="intro" aria-hidden="true">
          <div className="logo">
            <ArrowLeftRight />
          </div>
          <strong>ALG-CONVERT</strong>
          <button onClick={() => tick(0)}>تخطي · {seconds}</button>
        </div>
      )}
      <header>
        <nav className="wrap">
          <button
            className="plain menu"
            aria-label={drawer}
            onClick={() => open(drawer)}
          >
            <Menu />
          </button>
          <div className="brand">
            <span className="logo">
              <ArrowLeftRight />
            </span>
            <div>
              <strong>ALG-CONVERT</strong>
              <small>محول الملفات المحلي الشامل</small>
            </div>
          </div>
          <div className="spacer" />
          <button disabled={busy} onClick={() => pick()}>
            <Plus /> <span>اختيار ملفات</span>
          </button>
          <button onClick={() => open(setting)}>
            <Settings />
            <span>{setting}</span>
          </button>
          <button
            disabled={busy}
            className="primary start"
            onClick={() => run()}
          >
            <Rocket />
            {busy ? "جارٍ التحويل" : "بدء التحويل"}
          </button>
        </nav>
      </header>
      <main className="wrap">
        <section className="hero">
          <div
            className="art"
            style={{
              backgroundImage: `url(${new URL("banner.jpg", location.href).href})`,
            }}
          />
          <div>
            <h1>
              <bdi>ALG-CONVERT...</bdi> محولك المحلي الشامل
            </h1>
            <p>
              <ShieldCheck />
              خصوصيتك أولاً، تحويل محلي 100% دون رفع ملفاتك لأي خادم
            </p>
            <div className="support">
              <UserRound />
              م/ وائل الجمال <i />
              <Phone />
              <bdi>01222355769</bdi>
            </div>
          </div>
        </section>
        <section className="toolbar">
          <button disabled={busy} onClick={() => open(addTitle)}>
            <FilePlus2 />
            {addTitle}
            <ChevronDown />
          </button>
          <button
            onClick={() => {
              toggle(false);
              showWheel(true);
            }}
          >
            <Aperture />
            تجربة القائمة الدائرية
          </button>
          <button disabled={busy} onClick={() => choose(pdf)}>
            <Files />
            {pdf}
          </button>
          <button disabled={busy} onClick={() => choose(image)}>
            <Images />
            {image}
          </button>
          <button onClick={() => open(watch)}>
            <FolderSync />
            {watch}
          </button>
          <button
            disabled={busy}
            className="danger"
            onClick={() => {
              if (rows.length) open("مسح الطابور");
              else message("الطابور فارغ بالفعل");
            }}
          >
            <Trash2 />
            مسح الطابور
          </button>
        </section>
        <div className="workspace">
          <section className="panel queue">
            <div className="head">
              <ListChecks />
              <h2>طابور المعالجة</h2>
              <em>{rows.length}</em>
              <div className="spacer" />
              <button
                title="إيقاف مؤقت بعد الملف الحالي"
                disabled={!busy}
                onClick={() => {
                  halt.current = !paused;
                  pause(!paused);
                }}
              >
                {paused ? <Play /> : <Pause />}
              </button>
              <button title="إلغاء" disabled={!busy} onClick={cancel}>
                <Square />
              </button>
            </div>
            <div className="bulk">
              <Layers /> تحويل الكل إلى{" "}
              <select
                disabled={busy}
                value={target}
                onChange={(e) => apply(e.target.value)}
              >
                <option value="">اختر الصيغة</option>
                {formats.slice(0, 15).map((x) => (
                  <option key={x[0]}>{x[0]}</option>
                ))}
              </select>
              <div className="spacer" />
              <span>
                الحجم الإجمالي: <bdi>{size(total)}</bdi>
              </span>
            </div>
            {rows.length === 0 ? (
              <div
                className={"drop " + (drag ? "drag" : "")}
                onClick={() => pick()}
              >
                <FolderArt />
                <h3>اسحب وأفلت ملفاتك هنا</h3>
                <p>أو اختر ملفات من جهازك للبدء في التحويل</p>
                <button className="primary">
                  <Plus />
                  اختيار ملفات
                </button>
                <small>
                  <LockKeyhole /> ملفاتك آمنة وتتم معالجتها محلياً
                </small>
              </div>
            ) : (
              <div className={"table " + (drag ? "drag" : "")}>
                <div className="row labels">
                  <span>#</span>
                  <span>اسم الملف</span>
                  <span>تحويل إلى</span>
                  <span>الحالة</span>
                  <span>الإجراءات</span>
                </div>
                {rows.map((x, i) => (
                  <div className="row" key={x.id}>
                    <span>{i + 1}</span>
                    <strong title={x.file.name} dir="auto">
                      {x.file.name}
                    </strong>
                    <select
                      disabled={busy}
                      value={x.to}
                      onChange={(e) => change(x.id, reset(x, e.target.value))}
                    >
                      {choices(x.file).map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                    <span className="status" data-p={x.p}>
                      {x.status === "جارٍ" ? x.p + "%" : x.status}
                      <progress value={x.p} max="100" />
                    </span>
                    <div className="actions">
                      <button
                        title={preview}
                        onClick={() => {
                          setView(x);
                          open(preview);
                        }}
                      >
                        <Eye />
                      </button>
                      {x.url && (
                        <>
                          <a title="تنزيل" href={x.url} download={x.name}>
                            <Download />
                          </a>
                          <button
                            disabled={busy}
                            title="تراجع عن نتيجة الطابور"
                            onClick={() => change(x.id, reset(x))}
                          >
                            <Undo2 />
                          </button>
                        </>
                      )}
                      <button
                        disabled={busy}
                        title="حذف"
                        onClick={() => {
                          reset(x);
                          setRows(rows.filter((r) => r !== x));
                        }}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  className="plain more"
                  disabled={busy}
                  onClick={() => pick()}
                >
                  <Plus />
                  إضافة ملفات
                </button>
              </div>
            )}
            <div className="summary">
              <span>
                <Files /> {rows.length} ملفات
              </span>
              <span>
                <CheckCircle2 /> {done} مكتمل
              </span>
              <span>
                <History /> {rows.length - done} في الانتظار
              </span>
              <div className="spacer" />
              <bdi>
                {rows.length
                  ? Math.round(rows.reduce((n, x) => n + x.p, 0) / rows.length)
                  : 0}
                %
              </bdi>
            </div>
          </section>
          <section className="panel catalog">
            <div className="head">
              <LayoutGrid />
              <h2>دليل الصيغ والأدوات</h2>
              <div className="spacer" />
              <button
                title="تصفية الأدوات"
                onClick={() => open("تصفية الأدوات")}
              >
                <SlidersHorizontal />
              </button>
            </div>
            <div className="search">
              <Search />
              <input
                placeholder="ابحث عن صيغة أو أداة..."
                value={query}
                onChange={(e) => {
                  search(e.target.value);
                  page(0);
                }}
              />
              {query && (
                <button className="plain" onClick={() => search("")}>
                  <X />
                </button>
              )}
            </div>
            <div className="tabline">
              <div ref={tabs} className="tabs">
                {categories.map((x, i) => (
                  <button
                    key={x}
                    className={i === cat ? "selected" : ""}
                    onClick={() => tab(i)}
                  >
                    {x}
                  </button>
                ))}
              </div>
              <button
                className="plain"
                aria-label="المزيد من التصنيفات"
                onClick={() => {
                  const el = tabs.current!;
                  el.scrollTo({
                    left:
                      Math.abs(el.scrollLeft) + el.clientWidth >=
                      el.scrollWidth - 5
                        ? 0
                        : el.scrollLeft - 230,
                    behavior: "smooth",
                  });
                }}
              >
                <ChevronLeft />
              </button>
            </div>
            <div className="cards">
              {list
                .slice(index * 9, index * 9 + 9)
                .map(([name, desc, color]) => (
                  <button
                    disabled={busy}
                    key={name}
                    onClick={() => choose(name)}
                  >
                    <Paper name={name} color={color} />
                    <div>
                      <strong>{name}</strong>
                      <small>{desc}</small>
                    </div>
                  </button>
                ))}
              {!list.length && <p>لا توجد نتائج مطابقة</p>}
            </div>
            <div className="pages">
              {Array.from({ length: Math.ceil(list.length / 9) }, (_, i) => (
                <button
                  key={i}
                  title={"صفحة " + (i + 1)}
                  onClick={() => page(i)}
                  className={i === index ? "on" : ""}
                />
              ))}
            </div>
          </section>
        </div>
        <footer>
          <span className="ready">
            <u />
            {paused ? "متوقف مؤقتاً" : busy ? "جارٍ التحويل" : "جاهز للعمل"}
          </span>
          <i />
          <span>
            <ShieldCheck /> معالجة محلية 100%
          </span>
          <i />
          <span>
            <HardDrive /> {host ? "Windows" : "نسخة الويب"}
          </span>
          <div className="spacer" />
          {seconds > 0 ? (
            <button className="splash plain" onClick={() => tick(0)}>
              <ArrowLeftRight /> ALG-CONVERT · تخطي {seconds}
            </button>
          ) : (
            <bdi>ALG-CONVERT v1.0.0</bdi>
          )}
        </footer>
      </main>
      {wheel && (
        <Wheel
          s={s}
          tools={tools}
          toggle={() => toggle(!tools)}
          close={() => {
            showWheel(false);
            hover(false);
          }}
          select={(x) => choose(x)}
          drop={(x, f) => {
            hover(false);
            choose(x, f);
          }}
        />
      )}
      <dialog
        ref={dialog}
        className={modal === drawer ? "drawer" : ""}
        onCancel={() => open("")}
        onClick={(e) => {
          if (e.target === dialog.current) open("");
        }}
      >
        <div className="inside">
          <div className="head">
            <h2>{modal}</h2>
            <div className="spacer" />
            <button onClick={() => open("")}>
              <X />
            </button>
          </div>
          {modal === drawer && !host && (
            <button onClick={() => open(install)}>
              <Download />
              {install}
            </button>
          )}
          {modal === install && (
            <>
              <p>
                نسخة Windows 10/11 x64 تجريبية غير موقّعة. تتطلب Microsoft Edge
                WebView2 Runtime. تحقّق من البصمة قبل التشغيل.
              </p>
              {[
                ["ALG-CONVERT-Setup-x64.exe", "مثبّت Windows"],
                ["ALG-CONVERT-Portable-x64.zip", "النسخة المحمولة"],
                ["SHA256SUMS.txt", "بصمات SHA-256"],
              ].map(([file, label]) => (
                <a
                  className="get"
                  href={"./downloads/" + file}
                  download={file}
                  key={file}
                >
                  <Download />
                  {label}
                </a>
              ))}
            </>
          )}
          {modal === drawer &&
            [
              [setting, Settings],
              [dial, Aperture],
              [history, History],
              [watch, FolderSync],
              [help, CircleHelp],
            ].map(([title, I]) => (
              <button key={String(title)} onClick={() => open(String(title))}>
                <I />
                {String(title)}
              </button>
            ))}
          {modal === addTitle && (
            <>
              <button className="primary" onClick={() => pick()}>
                <FilePlus2 />
                اختيار ملفات
              </button>
              <button onClick={() => pick("", true)}>
                <FolderPlus />
                اختيار مجلد
              </button>
              <p>يمكنك تحديد عدة ملفات في المرة الواحدة.</p>
            </>
          )}
          {modal === setting && (
            <>
              <label>
                اللون المميز
                <input
                  type="color"
                  value={s.color}
                  onChange={(e) => patch({ color: e.target.value })}
                />
                <button onClick={() => patch({ color: defaults.color })}>
                  <RotateCcw />
                  استعادة البرتقالي
                </button>
              </label>
              {select("motion", "حركة الأزرار", [
                "ناعمة",
                "سريعة",
                "بارزة",
                "إيقاف الحركة",
              ])}
              {select("key", "اختصار السحب", ["Ctrl", "Alt", "Shift"])}
              <button onClick={() => open(dial)}>
                <Aperture />
                {dial}
              </button>
              <button onClick={() => open(history)}>
                <History />
                {history}
              </button>
              <button onClick={() => open("محركات Windows")}>
                <Settings />
                محركات Windows
              </button>
            </>
          )}
          {modal === dial && (
            <>
              {select("shape", "التصميم", ["حلقة", "بتلات", "مربعات"])}
              {(
                [
                  ["size", "القطر", 280, 540],
                  ["thick", "السماكة", 50, 112],
                  ["round", "استدارة المربعات", 0, 44],
                  ["gap", "فواصل الحلقة", 1, 15],
                  ["angle", "زاوية البداية", 0, 360],
                  ["speed", "مدة الحركة", 1, 5],
                ] as const
              ).map(([k, l, min, max]) => (
                <label key={k}>
                  {l}
                  <input
                    type="range"
                    min={min}
                    max={max}
                    value={s[k]}
                    onChange={(e) => patch({ [k]: +e.target.value })}
                  />
                  {s[k]}
                </label>
              ))}
              <label>
                الحركة
                <select
                  value={s.animation}
                  onChange={(e) => patch({ animation: +e.target.value })}
                >
                  {["إيقاف", "ظهور ناعم", "مدار ضوئي", "نبض", "موجة"].map(
                    (x, i) => (
                      <option key={x} value={i}>
                        {x}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <label>
                ترتيب تلقائي حسب الاستخدام
                <input
                  type="checkbox"
                  checked={s.auto}
                  onChange={(e) => patch({ auto: e.target.checked })}
                />
              </label>
              <button
                className="primary"
                onClick={() => {
                  toggle(false);
                  showWheel(true);
                }}
              >
                تجربة الدائرة
              </button>
            </>
          )}
          {modal === history && (
            <>
              <p>
                آخر 100 نتيجة · الإجمالي المسجّل:{" "}
                {Object.values(s.uses).reduce((a, b) => a + b, 0)}
              </p>
              {log.map((x, i) => (
                <small key={i} dir="auto">
                  {x}
                </small>
              ))}
              <button
                className="danger"
                onClick={() => {
                  logs([]);
                  patch({ uses: {} });
                }}
              >
                مسح السجل والإحصاءات
              </button>
            </>
          )}
          {modal === "تصفية الأدوات" &&
            categories.map((x, i) => (
              <button
                key={x}
                onClick={() => {
                  tab(i);
                  open("");
                }}
              >
                {x}
              </button>
            ))}
          {modal === preview && view && (
            <Preview
              f={view.file}
              url={view.name?.match(/\.(png|jpg|webp)$/) ? view.url : undefined}
            />
          )}
          {modal === "مسح الطابور" && (
            <>
              <p>
                إزالة جميع الملفات والنتائج من الطابور؟ لن تُحذف الملفات الأصلية.
              </p>
              <button
                className="primary"
                onClick={() => {
                  rows.forEach((x) => reset(x));
                  setRows([]);
                  open("");
                }}
              >
                تأكيد المسح
              </button>
            </>
          )}
          {(modal === pdf || modal === image) && (
            <>
              <div className="ops">
                {Object.entries(modal === pdf ? pdfOps : imgOps).map(
                  ([k, l]) => (
                    <button
                      key={k}
                      className={current === k ? "selected" : ""}
                      onClick={() => operation(k)}
                    >
                      {l}
                    </button>
                  ),
                )}
              </div>
              {current === "edit" && (
                <>
                  <div className="fields">
                    {field("width", "العرض بالبكسل")}
                    {field("height", "الارتفاع بالبكسل")}
                    {field("cut", "قص من كل طرف %", 0, 45)}
                    {field("kb", "حجم تقريبي KB (JPG / WebP)")}
                  </div>
                  <label>
                    الدوران
                    <select
                      value={opt.angle}
                      onChange={(e) =>
                        options({ ...opt, angle: +e.target.value })
                      }
                    >
                      {[0, 90, 180, 270].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    الجودة
                    <input
                      type="range"
                      min="5"
                      max="100"
                      value={opt.quality}
                      onChange={(e) =>
                        options({ ...opt, quality: +e.target.value })
                      }
                    />
                    {opt.quality}%
                  </label>
                </>
              )}
              {current === "split" && (
                <label>
                  النطاقات (فارغ لكل صفحة)
                  <input
                    dir="ltr"
                    placeholder="3,1-2"
                    value={opt.range}
                    onChange={(e) => options({ ...opt, range: e.target.value })}
                  />
                </label>
              )}
              {current === "mark" && (
                <label>
                  علامة لاتينية
                  <input
                    value={opt.text}
                    onChange={(e) => options({ ...opt, text: e.target.value })}
                  />
                </label>
              )}
              {current === "a4" && (
                <>
                  <label>
                    صور لكل صفحة
                    <select
                      value={opt.count}
                      onChange={(e) =>
                        options({ ...opt, count: +e.target.value })
                      }
                    >
                      {[2, 4, 6, 8].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  {field("margin", "الهوامش بالنقاط", 0, 100)}
                  <label>
                    عرضي
                    <input
                      type="checkbox"
                      checked={opt.landscape}
                      onChange={(e) =>
                        options({ ...opt, landscape: e.target.checked })
                      }
                    />
                  </label>
                </>
              )}
              <b>الملفات المتوافقة في الطابور ({filtered.length})</b>
              {filtered.map((x, i) => (
                <label key={x.id}>
                  <bdi>{x.file.name}</bdi>
                  <button disabled={!i} onClick={() => move(x, i - 1)}>
                    <ArrowUp />
                  </button>
                  <button
                    disabled={i === filtered.length - 1}
                    onClick={() => move(x, i + 1)}
                  >
                    <ArrowDown />
                  </button>
                </label>
              ))}
              <button onClick={() => pick()}>
                <Plus />
                إضافة ملفات
              </button>
              <button
                disabled={
                  !filtered.length ||
                  (["merge", "horizontal", "vertical"].includes(current) &&
                    filtered.length < 2)
                }
                className="primary"
                onClick={() => run(current, filtered)}
              >
                <FileCheck2 />
                تنفيذ وحفظ النتيجة
              </button>
            </>
          )}
          {modal === archive && (
            <>
              <p>
                أضف ملفات لتجميعها في أرشيف، أو اختر ملف ZIP لفكّه إلى الطابور
                (حتى 500 ملف و150 ميغابايت بعد الفك).
              </p>
              <button onClick={() => pick()}>
                <Plus />
                إضافة ملفات ({rows.length})
              </button>
              {rows.map(
                (x) =>
                  ext(x.file) === "ZIP" && (
                    <button key={x.id} onClick={() => extract(x.file)}>
                      فكّ {x.file.name}
                    </button>
                  ),
              )}
              <button
                disabled={!rows.length}
                className="primary"
                onClick={() =>
                  run(rows.length > 1 ? "archive" : "singlezip", rows)
                }
              >
                ضغط وتنزيل ZIP
              </button>
            </>
          )}
          {modal === watch && (
            <>
              <p>
                في تطبيق Windows، تُحوّل الصور الجديدة إلى PNG في Converted ويُنقل
                الأصل إلى Archive بعد النجاح.
              </p>
              {host ? (
                <>
                  <bdi>{watching}</bdi>
                  <button
                    onClick={() =>
                      host.postMessage(watching ? "stop" : "watch")
                    }
                  >
                    <FolderOpen />
                    {watching ? "إيقاف المراقبة" : "اختيار مجلد ومراقبته"}
                  </button>
                </>
              ) : (
                <>
                  <p>
                    المراقبة المستمرة تتطلب نسخة Windows. يمكنك استيراد مجلد
                    الآن للمعالجة مرة واحدة.
                  </p>
                  <button
                    onClick={() => {
                      open("");
                      pick("", true);
                    }}
                  >
                    <FolderOpen />
                    استيراد مجلد
                  </button>
                  <button onClick={() => open(install)}>
                    <Download />
                    {install}
                  </button>
                </>
              )}
            </>
          )}
          {(modal === ai || modal === "محركات Windows") && (
            <p>
              لا تتضمن هذه النسخة محركات{" "}
              {modal === ai
                ? "U²-Netp وReal-ESRGAN وWhisper"
                : "FFmpeg وWhisper وLibreOffice"}
              . لا يتم تنزيل أي نموذج أو إرسال ملفاتك إلى خدمات خارجية.
            </p>
          )}
          {modal === help && (
            <>
              <strong>ALG-CONVERT</strong>
              <p>
                للتحويل السريع اسحب ملفاً مع الضغط على {s.key}، وبدّل بين الأدوات
                والصيغ بمفتاح Tab. تُحفظ النتائج بالتنزيل ولا نعدّل الملفات
                الأصلية.
              </p>
              <p>
                المطور والدعم الفني: م/ وائل الجمال | <bdi>01222355769</bdi>
              </p>
            </>
          )}
        </div>
      </dialog>
      {(toast || active) && (
        <div className="toast" role="status" onClick={() => notify("")}>
          {active ? (
            <bdi>
              {active.file.name} → {active.to} · {active.p}%
            </bdi>
          ) : (
            toast
          )}
        </div>
      )}
    </div>
  );
}
