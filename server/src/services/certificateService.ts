import { readFileSync } from "node:fs";
import PDFDocument from "pdfkit";

const inter = readFileSync(require.resolve("@fontsource/inter/files/inter-latin-600-normal.woff"));
const ink = "#29252A";
const rust = "#923116";

interface Certificate {
  id: string;
  name: string;
  usn: string | null;
  event: string;
  club: string;
  completed: Date;
  points: number;
}

export function createCertificate(input: Certificate): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4", layout: "landscape", margin: 0,
      info: { Title: "Certificate of completion", Author: "Campusly" },
    });
    const parts: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => parts.push(chunk));
    doc.on("error", reject);
    doc.on("end", () => resolve(Buffer.concat(parts)));

    const { width, height } = doc.page;
    const center = width / 2;
    doc.rect(0, 0, width, height).fill("#FFFCF8");
    doc.rect(21, 21, width - 42, height - 42).lineWidth(2).stroke(rust);
    doc.rect(28, 28, width - 56, height - 56).lineWidth(0.6).stroke("#D0AE94");
    doc.roundedRect(center - 60, 50, 120, 30, 15).fill(rust);
    doc.registerFont("Inter", inter);

    function line(value: string, top: number, size: number, color = ink, font = "Helvetica") {
      doc.font(font).fontSize(size).fillColor(color)
        .text(value, 60, top, { width: width - 120, align: "center" });
    }

    function field(value: string, y: number, size: number, maxHeight: number, color: string) {
      const text = value.replace(/\s+/g, " ").trim();
      const options = { width: width - 150, align: "center" as const };
      doc.font("Inter").fontSize(size).fillColor(color);
      while (size > 9 && doc.heightOfString(text, options) > maxHeight) doc.fontSize(--size);
      doc.text(text, 75, y - doc.heightOfString(text, options) / 2, options);
    }

    line("Campusly", 56, 14, "#FFFFFF", "Inter");
    line("BMS COLLEGE OF ENGINEERING   /   BENGALURU", 97, 11, rust, "Helvetica-Bold");
    line("Certificate of Completion", 125, 39, ink, "Times-Bold");
    line("Presented to", 193, 14);
    field(input.name, 246, 31, 59, rust);
    line("USN   " + (input.usn || "Not recorded"), 281, 12);
    line("For completing", 320, 14);
    field(input.event, 373, 23, 68, ink);
    field("Organized by " + input.club, 427, 14, 35, rust);
    doc.moveTo(110, 462).lineTo(width - 110, 462).stroke("#D0AE94");
    const date = input.completed.toLocaleDateString("en-GB", {
      day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata",
    });
    line(`Completed on ${date}     |     ${input.points} activity points awarded`, 483, 13, ink, "Helvetica-Bold");
    line("Certificate ID   " + input.id, 529, 10, "#645E65");
    doc.end();
  });
}
