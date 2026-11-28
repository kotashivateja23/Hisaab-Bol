import { jsPDF } from "jspdf";
import type { ContractorRecord, LedgerEntry } from "../types/ledger";
import { UI_STRINGS, type RegionLanguage } from "./i18n";
import {
  formatRegionalFullDate,
  formatRegionalMonthYear,
  formatRupees,
  getLocalDateISO,
} from "./teluguNumbers";

export interface ContractorMonthlyReportData {
  contractorId: string;
  contractorName: string;
  yearMonth: string;
  monthEntries: LedgerEntry[];
  monthEarned: number;
  monthReceived: number;
  monthBalance: number;
  shiftsCount: number;
  paymentsCount: number;
  allTimeEarned: number;
  allTimeReceived: number;
  allTimeBalance: number;
}

export function buildContractorMonthlyReportData(params: {
  contractor: ContractorRecord;
  entries: LedgerEntry[];
  yearMonth: string;
}): ContractorMonthlyReportData {
  const { contractor, entries, yearMonth } = params;

  const contractorEntries = entries.filter(
    (e) => e.contractorId === contractor.id
  );

  let allTimeEarned = 0;
  let allTimeReceived = 0;
  for (const e of contractorEntries) {
    if (e.type === "earnings") allTimeEarned += e.amount;
    else allTimeReceived += e.amount;
  }

  const monthEntries = contractorEntries
    .filter((e) => e.localDate.startsWith(yearMonth))
    .sort((a, b) => {
      const dateCmp = a.localDate.localeCompare(b.localDate);
      if (dateCmp !== 0) return dateCmp;
      return a.createdAt - b.createdAt;
    });

  let monthEarned = 0;
  let monthReceived = 0;
  let shiftsCount = 0;
  let paymentsCount = 0;
  for (const e of monthEntries) {
    if (e.type === "earnings") {
      monthEarned += e.amount;
      shiftsCount += 1;
    } else {
      monthReceived += e.amount;
      paymentsCount += 1;
    }
  }

  return {
    contractorId: contractor.id,
    contractorName: contractor.name,
    yearMonth,
    monthEntries,
    monthEarned,
    monthReceived,
    monthBalance: monthEarned - monthReceived,
    shiftsCount,
    paymentsCount,
    allTimeEarned,
    allTimeReceived,
    allTimeBalance: allTimeEarned - allTimeReceived,
  };
}

export function buildPdfFileName(
  contractorName: string,
  yearMonth: string
): string {
  const cleaned = contractorName
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{M}\p{N}_-]+/gu, "")
    .slice(0, 40);
  const base = cleaned || "contractor";
  return `${base}-${yearMonth}-hisaab.pdf`;
}

// High-DPI A4 Canvas (150 DPI: 1240 x 1754 px) so Telugu/Hindi/Tamil/Marathi Unicode shapes natively via browser engine
const PAGE_W = 1240;
const PAGE_H = 1754;
const MARGIN_X = 76;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const BOTTOM_SAFE_Y = PAGE_H - 120;

const SANS_STACK =
  '"Noto Sans Telugu", "Noto Sans Devanagari", "Noto Sans Tamil", "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
const MONO_STACK =
  '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

function createPageCanvas(): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement("canvas");
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable.");
  }
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);
  return { canvas, ctx };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill?: string,
  stroke?: string
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawTruncatedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  align: CanvasTextAlign = "left"
) {
  ctx.textAlign = align;
  let output = text;
  if (ctx.measureText(output).width > maxWidth) {
    while (output.length > 1 && ctx.measureText(`${output}…`).width > maxWidth) {
      output = output.slice(0, -1);
    }
    output = `${output}…`;
  }
  ctx.fillText(output, x, y);
}

function drawTableHeader(
  ctx: CanvasRenderingContext2D,
  y: number,
  t: (typeof UI_STRINGS)[RegionLanguage]
): number {
  const rowH = 54;
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, rowH, 8, "#F3F0E8", "#D9D5CC");

  ctx.fillStyle = "#44403C";
  ctx.font = `700 20px ${SANS_STACK}`;
  ctx.textBaseline = "middle";

  const midY = y + rowH / 2;
  drawTruncatedText(ctx, "#", MARGIN_X + 20, midY, 45, "left");
  drawTruncatedText(ctx, t.pdfColDate, MARGIN_X + 76, midY, 260, "left");
  drawTruncatedText(ctx, t.pdfColType, MARGIN_X + 356, midY, 310, "left");
  drawTruncatedText(ctx, t.pdfColEarned, MARGIN_X + 860, midY, 175, "right");
  drawTruncatedText(
    ctx,
    t.pdfColReceived,
    MARGIN_X + CONTENT_W - 24,
    midY,
    180,
    "right"
  );

  return y + rowH;
}

export async function generateAndDownloadContractorPdf(params: {
  contractor: ContractorRecord;
  entries: LedgerEntry[];
  yearMonth: string;
  language: RegionLanguage;
  workerName?: string | null;
}): Promise<{ fileName: string; report: ContractorMonthlyReportData }> {
  const { contractor, entries, yearMonth, language, workerName } = params;
  const t = UI_STRINGS[language];

  if (typeof document !== "undefined" && "fonts" in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with available system fonts
    }
  }

  const report = buildContractorMonthlyReportData({
    contractor,
    entries,
    yearMonth,
  });

  const pages: Array<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }> =
    [];
  let page = createPageCanvas();
  pages.push(page);
  let ctx = page.ctx;
  let y = 72;

  // Top Header Band
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, 134, 14, "#FAF9F5", "#D9D5CC");
  ctx.fillStyle = "#C2410C";
  ctx.fillRect(MARGIN_X, y + 18, 8, 98);

  ctx.textBaseline = "top";
  ctx.fillStyle = "#141413";
  ctx.font = `700 36px ${SANS_STACK}`;
  drawTruncatedText(ctx, t.brandTitle, MARGIN_X + 28, y + 22, 540, "left");

  ctx.fillStyle = "#57534E";
  ctx.font = `600 22px ${SANS_STACK}`;
  drawTruncatedText(ctx, t.pdfDocSubtitle, MARGIN_X + 28, y + 74, 620, "left");

  // Right side metadata (date + worker name)
  const todayLabel = formatRegionalFullDate(getLocalDateISO(), language);
  ctx.fillStyle = "#57534E";
  ctx.font = `500 18px ${SANS_STACK}`;
  drawTruncatedText(
    ctx,
    `${t.pdfGeneratedOn} ${todayLabel}`,
    MARGIN_X + CONTENT_W - 24,
    y + 28,
    400,
    "right"
  );
  if (workerName && workerName.trim()) {
    ctx.fillStyle = "#141413";
    ctx.font = `600 19px ${SANS_STACK}`;
    drawTruncatedText(
      ctx,
      `${t.pdfWorkerLabel} ${workerName.trim()}`,
      MARGIN_X + CONTENT_W - 24,
      y + 62,
      400,
      "right"
    );
  }
  y += 162;

  // Contractor & Month Title Strip
  ctx.fillStyle = "#57534E";
  ctx.font = `600 18px ${SANS_STACK}`;
  drawTruncatedText(ctx, t.pdfContractorLabel, MARGIN_X, y, 480, "left");
  drawTruncatedText(
    ctx,
    t.pdfMonthLabel,
    MARGIN_X + CONTENT_W,
    y,
    420,
    "right"
  );
  y += 28;

  ctx.fillStyle = "#141413";
  ctx.font = `700 32px ${SANS_STACK}`;
  drawTruncatedText(ctx, report.contractorName, MARGIN_X, y, 620, "left");
  ctx.fillStyle = "#C2410C";
  drawTruncatedText(
    ctx,
    formatRegionalMonthYear(yearMonth, language),
    MARGIN_X + CONTENT_W,
    y,
    420,
    "right"
  );
  y += 56;

  // 3 Summary Cards (Month Earned, Month Received, Month Net Balance)
  const gap = 20;
  const cardW = Math.floor((CONTENT_W - gap * 2) / 3);
  const cardH = 122;

  // Card 1: Earned
  drawRoundedRect(ctx, MARGIN_X, y, cardW, cardH, 12, "#FAF9F5", "#D9D5CC");
  ctx.fillStyle = "#57534E";
  ctx.font = `600 19px ${SANS_STACK}`;
  drawTruncatedText(ctx, t.monthEarnedLabel, MARGIN_X + 20, y + 18, cardW - 40);
  ctx.fillStyle = "#141413";
  ctx.font = `700 32px ${MONO_STACK}`;
  drawTruncatedText(
    ctx,
    formatRupees(report.monthEarned),
    MARGIN_X + 20,
    y + 50,
    cardW - 40
  );
  ctx.fillStyle = "#57534E";
  ctx.font = `500 16px ${SANS_STACK}`;
  drawTruncatedText(
    ctx,
    `${report.shiftsCount} ${t.workDaysSuffix}`,
    MARGIN_X + 20,
    y + 92,
    cardW - 40
  );

  // Card 2: Received
  const card2X = MARGIN_X + cardW + gap;
  drawRoundedRect(ctx, card2X, y, cardW, cardH, 12, "#F0FDF4", "#BBF7D0");
  ctx.fillStyle = "#166534";
  ctx.font = `600 19px ${SANS_STACK}`;
  drawTruncatedText(ctx, t.monthReceivedLabel, card2X + 20, y + 18, cardW - 40);
  ctx.fillStyle = "#15803D";
  ctx.font = `700 32px ${MONO_STACK}`;
  drawTruncatedText(
    ctx,
    formatRupees(report.monthReceived),
    card2X + 20,
    y + 50,
    cardW - 40
  );
  ctx.fillStyle = "#166534";
  ctx.font = `500 16px ${SANS_STACK}`;
  drawTruncatedText(
    ctx,
    `${report.paymentsCount} ${t.paymentsSuffix}`,
    card2X + 20,
    y + 92,
    cardW - 40
  );

  // Card 3: Balance
  const card3X = card2X + cardW + gap;
  const balBg = report.monthBalance > 0 ? "#FFF7ED" : "#FAF9F5";
  const balBorder = report.monthBalance > 0 ? "#FDBA74" : "#D9D5CC";
  drawRoundedRect(ctx, card3X, y, cardW, cardH, 12, balBg, balBorder);
  ctx.fillStyle = report.monthBalance > 0 ? "#9A3412" : "#57534E";
  ctx.font = `600 19px ${SANS_STACK}`;
  drawTruncatedText(
    ctx,
    report.monthBalance >= 0 ? t.monthBalanceLabel : t.overpaidLabel,
    card3X + 20,
    y + 18,
    cardW - 40
  );
  ctx.fillStyle =
    report.monthBalance > 0
      ? "#B45309"
      : report.monthBalance === 0
        ? "#15803D"
        : "#141413";
  ctx.font = `700 32px ${MONO_STACK}`;
  drawTruncatedText(
    ctx,
    formatRupees(Math.abs(report.monthBalance)),
    card3X + 20,
    y + 50,
    cardW - 40
  );
  ctx.fillStyle = "#57534E";
  ctx.font = `500 16px ${SANS_STACK}`;
  drawTruncatedText(
    ctx,
    report.monthBalance === 0
      ? t.pdfSettledLabel
      : report.monthBalance > 0
        ? t.dueLabel
        : t.overpaidLabel,
    card3X + 20,
    y + 92,
    cardW - 40
  );

  y += cardH + 22;

  // Running Cumulative Balance Bar
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, 52, 10, "#FAF9F5", "#E5E0D8");
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#44403C";
  ctx.font = `600 19px ${SANS_STACK}`;
  drawTruncatedText(
    ctx,
    t.pdfRunningBalanceLabel,
    MARGIN_X + 20,
    y + 26,
    620,
    "left"
  );
  ctx.fillStyle =
    report.allTimeBalance > 0
      ? "#B45309"
      : report.allTimeBalance === 0
        ? "#15803D"
        : "#141413";
  ctx.font = `700 22px ${MONO_STACK}`;
  const allTimeStatus =
    report.allTimeBalance > 0
      ? `${formatRupees(report.allTimeBalance)} (${t.dueLabel})`
      : report.allTimeBalance === 0
        ? `${formatRupees(0)} (${t.pdfSettledLabel})`
        : `${formatRupees(Math.abs(report.allTimeBalance))} (${t.overpaidLabel})`;
  drawTruncatedText(
    ctx,
    allTimeStatus,
    MARGIN_X + CONTENT_W - 20,
    y + 26,
    420,
    "right"
  );
  y += 74;

  // Chronological Table
  y = drawTableHeader(ctx, y, t);

  if (report.monthEntries.length === 0) {
    drawRoundedRect(ctx, MARGIN_X, y + 12, CONTENT_W, 92, 10, "#FAF9F5", "#ECE8DF");
    ctx.fillStyle = "#57534E";
    ctx.font = `600 22px ${SANS_STACK}`;
    ctx.textBaseline = "middle";
    drawTruncatedText(
      ctx,
      t.monthNoEntries,
      MARGIN_X + CONTENT_W / 2,
      y + 58,
      CONTENT_W - 48,
      "center"
    );
    y += 120;
  } else {
    const rowH = 52;
    report.monthEntries.forEach((entry, idx) => {
      if (y + rowH > BOTTOM_SAFE_Y - 120) {
        page = createPageCanvas();
        pages.push(page);
        ctx = page.ctx;
        y = 72;
        ctx.textBaseline = "top";
        ctx.fillStyle = "#57534E";
        ctx.font = `600 20px ${SANS_STACK}`;
        drawTruncatedText(
          ctx,
          `${report.contractorName} · ${formatRegionalMonthYear(yearMonth, language)}`,
          MARGIN_X,
          y,
          CONTENT_W,
          "left"
        );
        y += 38;
        y = drawTableHeader(ctx, y, t);
      }

      if (idx % 2 === 1) {
        ctx.fillStyle = "#FAF9F5";
        ctx.fillRect(MARGIN_X, y, CONTENT_W, rowH);
      }

      ctx.strokeStyle = "#ECE8DF";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(MARGIN_X, y + rowH);
      ctx.lineTo(MARGIN_X + CONTENT_W, y + rowH);
      ctx.stroke();

      const midY = y + rowH / 2;
      ctx.textBaseline = "middle";

      ctx.fillStyle = "#78716C";
      ctx.font = `600 18px ${MONO_STACK}`;
      drawTruncatedText(ctx, String(idx + 1), MARGIN_X + 20, midY, 45, "left");

      ctx.fillStyle = "#141413";
      ctx.font = `600 19px ${SANS_STACK}`;
      drawTruncatedText(
        ctx,
        formatRegionalFullDate(entry.localDate, language),
        MARGIN_X + 76,
        midY,
        265,
        "left"
      );

      const isPayment = entry.type === "payment";
      ctx.fillStyle = isPayment ? "#15803D" : "#9A3412";
      ctx.font = `700 19px ${SANS_STACK}`;
      drawTruncatedText(
        ctx,
        isPayment ? t.paymentEntryLabel : t.workEntryLabel,
        MARGIN_X + 356,
        midY,
        305,
        "left"
      );

      ctx.font = `700 21px ${MONO_STACK}`;
      if (!isPayment) {
        ctx.fillStyle = "#141413";
        drawTruncatedText(
          ctx,
          formatRupees(entry.amount),
          MARGIN_X + 860,
          midY,
          175,
          "right"
        );
        ctx.fillStyle = "#A8A29E";
        drawTruncatedText(
          ctx,
          "—",
          MARGIN_X + CONTENT_W - 24,
          midY,
          180,
          "right"
        );
      } else {
        ctx.fillStyle = "#A8A29E";
        drawTruncatedText(ctx, "—", MARGIN_X + 860, midY, 175, "right");
        ctx.fillStyle = "#15803D";
        drawTruncatedText(
          ctx,
          `+${formatRupees(entry.amount)}`,
          MARGIN_X + CONTENT_W - 24,
          midY,
          180,
          "right"
        );
      }

      y += rowH;
    });

    // Month Total Row
    if (y + 64 > BOTTOM_SAFE_Y - 120) {
      page = createPageCanvas();
      pages.push(page);
      ctx = page.ctx;
      y = 72;
    }

    drawRoundedRect(ctx, MARGIN_X, y + 6, CONTENT_W, 56, 8, "#F3F0E8", "#D9D5CC");
    const totMidY = y + 34;
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#141413";
    ctx.font = `700 21px ${SANS_STACK}`;
    drawTruncatedText(ctx, t.pdfTotalRowLabel, MARGIN_X + 76, totMidY, 450, "left");

    ctx.font = `700 22px ${MONO_STACK}`;
    drawTruncatedText(
      ctx,
      formatRupees(report.monthEarned),
      MARGIN_X + 860,
      totMidY,
      175,
      "right"
    );
    ctx.fillStyle = "#15803D";
    drawTruncatedText(
      ctx,
      formatRupees(report.monthReceived),
      MARGIN_X + CONTENT_W - 24,
      totMidY,
      180,
      "right"
    );
    y += 78;
  }

  // Signature Footer on Final Page
  const signY = Math.max(y + 44, PAGE_H - 220);
  if (signY + 100 > PAGE_H - 60) {
    page = createPageCanvas();
    pages.push(page);
    ctx = page.ctx;
  }
  const finalSignY = Math.min(Math.max(y + 52, PAGE_H - 220), PAGE_H - 180);

  ctx.strokeStyle = "#A8A29E";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, finalSignY);
  ctx.lineTo(MARGIN_X + 360, finalSignY);
  ctx.moveTo(MARGIN_X + CONTENT_W - 360, finalSignY);
  ctx.lineTo(MARGIN_X + CONTENT_W, finalSignY);
  ctx.stroke();

  ctx.textBaseline = "top";
  ctx.fillStyle = "#57534E";
  ctx.font = `600 18px ${SANS_STACK}`;
  drawTruncatedText(ctx, t.pdfWorkerSign, MARGIN_X, finalSignY + 12, 360, "left");
  drawTruncatedText(
    ctx,
    t.pdfContractorSign,
    MARGIN_X + CONTENT_W,
    finalSignY + 12,
    360,
    "right"
  );

  // Page numbers across all pages
  const totalPages = pages.length;
  pages.forEach((p, i) => {
    const pCtx = p.ctx;
    pCtx.textBaseline = "bottom";
    pCtx.fillStyle = "#78716C";
    pCtx.font = `500 16px ${SANS_STACK}`;
    drawTruncatedText(
      pCtx,
      t.brandTitle,
      MARGIN_X,
      PAGE_H - 42,
      400,
      "left"
    );
    drawTruncatedText(
      pCtx,
      `${t.pdfPageLabel} ${i + 1} / ${totalPages}`,
      MARGIN_X + CONTENT_W,
      PAGE_H - 42,
      200,
      "right"
    );
  });

  // Compile Canvas Pages into Printable A4 PDF via jsPDF
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  pages.forEach((p, idx) => {
    if (idx > 0) doc.addPage();
    const imgData = p.canvas.toDataURL("image/png");
    doc.addImage(imgData, "PNG", 0, 0, 210, 297, undefined, "FAST");
  });

  const fileName = buildPdfFileName(report.contractorName, yearMonth);
  const blob = doc.output("blob");

  const ua = typeof navigator !== "undefined" ? navigator.userAgent.toLowerCase() : "";
  const isIOS =
    /iphone|ipad|ipod/.test(ua) ||
    (typeof navigator !== "undefined" &&
      navigator.platform === "MacIntel" &&
      navigator.maxTouchPoints > 1);

  if (isIOS && typeof navigator !== "undefined" && typeof File !== "undefined") {
    try {
      const pdfFile = new File([blob], fileName, { type: "application/pdf" });
      if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          files: [pdfFile],
          title: fileName,
        });
        return { fileName, report };
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return { fileName, report };
      }
    }
  }

  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = fileName;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
  }, 10000);

  return { fileName, report };
}
