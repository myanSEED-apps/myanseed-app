const baseColumns = [
  ["id", "id"],
  ["name", "full_name"],
  ["email", "email"],
  ["participant_id", "public_id"],
  ["phone", "phone"],
  ["organization", "organization"],
  ["status", "status"],
  ["reason", "reason_for_joining"],
  ["submitted_at", "submitted_at"],
];

function escapeCsv(value) {
  let text = value == null ? "" : String(value);
  if (/^[\s]*[=+@-]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

function formatAnswer(value) {
  if (value == null) return "";
  if (Array.isArray(value))
    return value
      .map((item) => (item == null ? "" : String(item)))
      .filter(Boolean)
      .join("; ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function buildApplicationsCsv({ applications, questions, answers }) {
  const matrix = buildApplicationsMatrix({ applications, questions, answers });
  return `\uFEFF${matrix.map((row) => row.map(escapeCsv).join(",")).join("\n")}`;
}

export function buildApplicationsMatrix({ applications, questions, answers }) {
  const promptByQuestion = new Map();
  const promptLabels = new Map();
  for (const question of questions) {
    const prompt = String(question.prompt || "Registration answer").trim();
    const normalized = prompt.toLocaleLowerCase();
    promptByQuestion.set(String(question.id), normalized);
    if (!promptLabels.has(normalized)) promptLabels.set(normalized, prompt);
  }

  const questionColumns = [...promptLabels.entries()].map(([key, label]) => [
    key,
    `registration: ${label}`,
  ]);
  const answersByApplication = new Map();
  for (const row of answers) {
    const normalized = String(row.prompt_snapshot || "")
      .trim()
      .toLocaleLowerCase();
    const key = promptByQuestion.get(String(row.question_id)) || normalized;
    if (!key) continue;
    if (!answersByApplication.has(String(row.application_id)))
      answersByApplication.set(String(row.application_id), new Map());
    const values = answersByApplication.get(String(row.application_id));
    const answer = formatAnswer(row.answer);
    if (!answer) continue;
    values.set(key, values.has(key) ? `${values.get(key)}; ${answer}` : answer);
  }

  const columns = [
    ...baseColumns.map(([label]) => label),
    ...questionColumns.map(([, label]) => label),
  ];
  const rows = applications.map((application) => {
    const values = [
      ...baseColumns.map(([, key]) => {
        const value = application[key];
        if (key === "submitted_at" && value) {
          const date = new Date(value);
          return String(
            Number.isNaN(date.getTime()) ? value : date.toISOString(),
          );
        }
        return value == null ? "" : String(value);
      }),
    ];
    const applicantAnswers = answersByApplication.get(String(application.id));
    for (const [key] of questionColumns)
      values.push(applicantAnswers?.get(key) || "");
    return values.map((value) =>
      /^[\s]*[=+@-]/.test(value) ? `'${value}` : value,
    );
  });

  return [columns, ...rows];
}

function xmlEscape(value) {
  return String(value)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function columnName(index) {
  let name = "";
  for (let value = index + 1; value; value = Math.floor((value - 1) / 26))
    name = String.fromCharCode(65 + ((value - 1) % 26)) + name;
  return name;
}

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++)
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function zipStore(files) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const filename = Buffer.from(name, "utf8");
    const data = Buffer.from(content, "utf8");
    const checksum = crc32(data);
    const local = Buffer.alloc(30 + filename.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(filename.length, 26);
    filename.copy(local, 30);
    localParts.push(local, data);

    const central = Buffer.alloc(46 + filename.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt32LE(checksum, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(filename.length, 28);
    central.writeUInt32LE(offset, 42);
    filename.copy(central, 46);
    centralParts.push(central);
    offset += local.length + data.length;
  }
  const centralDirectory = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...localParts, centralDirectory, end]);
}

export function buildApplicationsXlsx(data) {
  const matrix = buildApplicationsMatrix(data);
  const rows = matrix
    .map((values, rowIndex) => {
      const cells = values
        .map((value, columnIndex) => {
          const reference = `${columnName(columnIndex)}${rowIndex + 1}`;
          return `<c r="${reference}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(value)}</t></is></c>`;
        })
        .join("");
      return `<row r="${rowIndex + 1}">${cells}</row>`;
    })
    .join("");
  const files = {
    "[Content_Types].xml":
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    "_rels/.rels":
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    "xl/workbook.xml":
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Applications" sheetId="1" r:id="rId1"/></sheets></workbook>',
    "xl/_rels/workbook.xml.rels":
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    "xl/worksheets/sheet1.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows}</sheetData></worksheet>`,
  };
  return zipStore(files);
}
