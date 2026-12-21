import { PDFDocument, degrees } from "pdf-lib";
import { heicTo } from "heic-to/next";
import { zipSync, unzipSync } from "fflate";
import * as XLS from "@e965/xlsx";
import { parse, stringify } from "yaml";
// @ts-expect-error untyped MP3 encoder
import lame from "lamejs-fixed";
const send = (value: unknown) => self.postMessage(value);
const blob = (bytes: any, type = "application/octet-stream") =>
  new Blob([bytes], { type });
async function run({ files, to, op, opt, pcm, bitmap }: any) {
  const file: File = files[0],
    ext = file.name.split(".").pop()!.toUpperCase();
  send(20);
  if (op === "extract") {
    let total = 0,
      count = 0;
    const content = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter(entry) {
        if (entry.name.endsWith("/")) return false;
        total += entry.originalSize;
        if (
          total > 150 * 1024 ** 2 ||
          ++count > 500 ||
          entry.name.includes("..") ||
          entry.name.includes("\\") ||
          entry.name.startsWith("/") ||
          entry.name === "__proto__"
        )
          throw Error();
        return true;
      },
    });
    return Object.entries(content).map(
      ([name, bytes]) => new File([blob(bytes)], name.split("/").pop()!),
    );
  }
  if (to === "ZIP" && op !== "split") {
    const content: Record<string, Uint8Array> = Object.create(null);
    for (const item of files) {
      let name = item.name,
        i = 1;
      while (name in content) name = `${i++}_${item.name}`;
      content[name] = new Uint8Array(await item.arrayBuffer());
    }
    return blob(zipSync(content), "application/zip");
  }
  if (pcm) {
    const channels = pcm.length,
      n = pcm[0].length,
      rate = 44100;
    if (to === "MP3") {
      const enc = new lame.Mp3Encoder(channels, rate, 160),
        parts = [];
      for (let i = 0; i < n; i += 1152) {
        parts.push(
          enc.encodeBuffer(
            ...pcm.map((x: Int16Array) => x.subarray(i, i + 1152)),
          ),
        );
        if (i % 115200 === 0) send(20 + Math.round((i / n) * 75));
      }
      parts.push(enc.flush());
      return new Blob(parts, { type: "audio/mpeg" });
    }
    const size = n * channels * 2,
      b = new DataView(new ArrayBuffer(44 + size));
    let p = 0;
    function str(s: string) {
      for (const c of s) b.setUint8(p++, c.charCodeAt(0));
    }
    function num(i: number, len = 4) {
      if (len === 4) b.setUint32(p, i, true);
      else b.setUint16(p, i, true);
      p += len;
    }
    str("RIFF");
    num(size + 36);
    str("WAVEfmt ");
    num(16);
    num(1, 2);
    num(channels, 2);
    num(rate);
    num(rate * channels * 2);
    num(channels * 2, 2);
    num(16, 2);
    str("data");
    num(size);
    for (let i = 0; i < n; i++) for (const ch of pcm) num(ch[i], 2);
    return blob(b, "audio/wav");
  }
  if (["SRT", "VTT"].includes(to)) {
    const text = (await file.text())
      .replace(/^\uFEFF?WEBVTT[^\n]*\n/i, "")
      .trim()
      .split(/\r?\n\s*\n/)
      .map((x, i) => {
        const l = x.split(/\r?\n/);
        if (!l[0].includes("-->")) l.shift();
        if (!l[0]?.includes("-->")) return "";
        l[0] = l[0].replace(
          /(\d+:\d+)[.,](\d{3})/g,
          `$1${to === "SRT" ? "," : "."}$2`,
        );
        return (to === "SRT" ? `${i + 1}\n` : "") + l.join("\n");
      })
      .filter(Boolean)
      .join("\n\n");
    if (!text) throw Error();
    return blob((to === "VTT" ? "WEBVTT\n\n" : "") + text);
  }
  if (["JSON", "YAML", "CSV", "XLSX", "XLS", "ODS"].includes(to)) {
    let book, data;
    if (["JSON", "YAML", "YML"].includes(ext)) {
      data =
        ext === "JSON"
          ? JSON.parse(await file.text())
          : parse(await file.text());
      book = XLS.utils.book_new();
      XLS.utils.book_append_sheet(
        book,
        XLS.utils.json_to_sheet(Array.isArray(data) ? data : [data]),
        "Data",
      );
    } else {
      book = XLS.read(await file.arrayBuffer(), { codepage: 65001 });
      data = XLS.utils.sheet_to_json(book.Sheets[book.SheetNames[0]]);
    }
    if (to === "JSON" || to === "YAML")
      return blob(
        to === "JSON" ? JSON.stringify(data, null, 2) : stringify(data),
      );
    return blob(XLS.write(book, { bookType: to.toLowerCase(), type: "array" }));
  }
  if (ext === "PDF") {
    const src = await PDFDocument.load(await file.arrayBuffer()),
      pdf = await PDFDocument.create();
    if (op === "split") {
      const out: Record<string, Uint8Array> = {};
      let i = 0;
      for (const range of (
        opt.range ||
        src
          .getPageIndices()
          .map((i) => i + 1)
          .join(",")
      ).split(",")) {
        const [a, b = a] = range.split("-").map(Number);
        if (
          !Number.isInteger(a) ||
          !Number.isInteger(b) ||
          a < 1 ||
          b < a ||
          b > src.getPageCount()
        )
          throw Error();
        const part = await PDFDocument.create();
        (
          await part.copyPages(src, src.getPageIndices().slice(a - 1, b))
        ).forEach((x) => part.addPage(x));
        out[`${++i}_${range.trim()}.pdf`] = await part.save();
      }
      return blob(zipSync(out), "application/zip");
    }
    for (const f of files) {
      const doc =
        f === file ? src : await PDFDocument.load(await f.arrayBuffer());
      (await pdf.copyPages(doc, doc.getPageIndices())).forEach((x) =>
        pdf.addPage(x),
      );
    }
    pdf.getPages().forEach((page, i) => {
      if (op === "number")
        page.drawText(`${i + 1}`, { x: page.getWidth() / 2, y: 18, size: 12 });
      if (op === "mark")
        page.drawText(opt.text || "ALG-CONVERT", {
          x: 50,
          y: page.getHeight() / 3,
          rotate: degrees(32),
          opacity: 0.25,
          size: 36,
        });
    });
    return blob(await pdf.save(), "application/pdf");
  }
  const images: ImageBitmap[] = bitmap
    ? [bitmap]
    : await Promise.all(
        files.map((f: File) =>
          /\.hei[cf]$/i.test(f.name)
            ? heicTo({ blob: f, type: "bitmap" })
            : createImageBitmap(f),
        ),
      );
  send(50);
  if (to === "PDF") {
    const pdf = await PDFDocument.create(),
      count = op === "a4" ? Number(opt.count) : 1,
      cols = count > 2 ? 2 : 1,
      rows = count / cols,
      [w, h] = opt.landscape ? [842, 595] : [595, 842],
      margin = Number(opt.margin),
      cw = (w - margin * 2) / cols,
      ch = (h - margin * 2) / rows;
    let page;
    for (let i = 0; i < images.length; i++) {
      const img = images[i],
        c = new OffscreenCanvas(img.width, img.height);
      c.getContext("2d")!.drawImage(img, 0, 0);
      const pic = await pdf.embedPng(
        await (await c.convertToBlob()).arrayBuffer(),
      );
      if (i % count === 0) page = pdf.addPage([w, h]);
      const { width, height } = pic.scaleToFit(cw - 4, ch - 4);
      page!.drawImage(pic, {
        x: margin + (i % cols) * cw + (cw - width) / 2,
        y:
          h - margin - (Math.floor((i % count) / cols) + 0.5) * ch - height / 2,
        width,
        height,
      });
    }
    return blob(await pdf.save(), "application/pdf");
  }
  const img = images[0],
    v = op === "vertical",
    join = v || op === "horizontal",
    angle = +opt.angle,
    swap = angle % 180 !== 0;
  const w =
      +opt.width ||
      Math.round((+opt.height * img.width) / img.height) ||
      img.width,
    h = +opt.height || Math.round((w * img.height) / img.width);
  const c = new OffscreenCanvas(
    join
      ? images.reduce((s, i) => (v ? Math.max(s, i.width) : s + i.width), 0)
      : swap
        ? h
        : w,
    join
      ? images.reduce((s, i) => (v ? s + i.height : Math.max(s, i.height)), 0)
      : swap
        ? w
        : h,
  );
  const ctx = c.getContext("2d")!;
  if (to === "JPG") {
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, c.width, c.height);
  }
  if (join) {
    let pos = 0;
    for (const i of images) {
      ctx.drawImage(i, v ? 0 : pos, v ? pos : 0);
      pos += v ? i.height : i.width;
    }
  } else {
    ctx.translate(c.width / 2, c.height / 2);
    ctx.rotate((angle * Math.PI) / 180);
    const cut = +opt.cut / 100;
    ctx.drawImage(
      img,
      img.width * cut,
      img.height * cut,
      img.width * (1 - cut * 2),
      img.height * (1 - cut * 2),
      -w / 2,
      -h / 2,
      w,
      h,
    );
  }
  send(80);
  let quality = opt.quality / 100,
    result;
  const type = "image/" + (to === "JPG" ? "jpeg" : to.toLowerCase());
  do {
    result = await c.convertToBlob({ type, quality });
    quality -= 0.05;
  } while (
    to !== "PNG" &&
    +opt.kb &&
    result.size > opt.kb * 1024 &&
    quality > 0.04
  );
  if (result.type !== type) throw Error();
  return result;
}
self.onmessage = (e) =>
  run(e.data)
    .then(send)
    .catch(() => send("تعذّرت قراءة الملف أو تطبيق الخيارات المحددة"));
