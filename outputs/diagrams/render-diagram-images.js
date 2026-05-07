const fs = require("fs");
const path = require("path");

const outDir = __dirname;

function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrap(text, maxChars) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    if (!line) {
      line = word;
    } else if (`${line} ${word}`.length <= maxChars) {
      line += ` ${word}`;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function textBlock(x, y, text, options = {}) {
  const {
    size = 28,
    weight = 500,
    fill = "#0f172a",
    anchor = "middle",
    maxChars = 24,
    lineHeight = size * 1.25,
    className = "",
  } = options;
  const lines = Array.isArray(text) ? text : wrap(text, maxChars);
  const firstY = y - ((lines.length - 1) * lineHeight) / 2;
  return `<text ${className ? `class="${className}"` : ""} x="${x}" y="${firstY}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${fill}" font-family="Inter, Segoe UI, Arial, sans-serif">${lines
    .map((line, index) => `<tspan x="${x}" dy="${index === 0 ? 0 : lineHeight}">${esc(line)}</tspan>`)
    .join("")}</text>`;
}

function roundedRect(x, y, w, h, options = {}) {
  const {
    r = 18,
    fill = "#ffffff",
    stroke = "#cbd5e1",
    strokeWidth = 2,
    opacity = 1,
    dash = "",
  } = options;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" opacity="${opacity}" ${dash ? `stroke-dasharray="${dash}"` : ""}/>`;
}

function line(x1, y1, x2, y2, options = {}) {
  const {
    stroke = "#64748b",
    strokeWidth = 2.5,
    dash = "",
    marker = "url(#arrow)",
    opacity = 1,
  } = options;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${strokeWidth}" opacity="${opacity}" ${dash ? `stroke-dasharray="${dash}"` : ""} ${marker ? `marker-end="${marker}"` : ""}/>`;
}

function elbow(points, options = {}) {
  const {
    stroke = "#64748b",
    strokeWidth = 2.5,
    dash = "",
    marker = "url(#arrow)",
    opacity = 1,
  } = options;
  return `<polyline points="${points.map(([x, y]) => `${x},${y}`).join(" ")}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" opacity="${opacity}" ${dash ? `stroke-dasharray="${dash}"` : ""} ${marker ? `marker-end="${marker}"` : ""}/>`;
}

function actor(x, y, label, accent = "#2563eb") {
  return `
    <g>
      <circle cx="${x}" cy="${y - 52}" r="24" fill="#ffffff" stroke="${accent}" stroke-width="5"/>
      <line x1="${x}" y1="${y - 28}" x2="${x}" y2="${y + 34}" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>
      <line x1="${x - 38}" y1="${y - 4}" x2="${x + 38}" y2="${y - 4}" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>
      <line x1="${x}" y1="${y + 34}" x2="${x - 32}" y2="${y + 88}" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>
      <line x1="${x}" y1="${y + 34}" x2="${x + 32}" y2="${y + 88}" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>
      ${roundedRect(x - 118, y + 104, 236, 66, { r: 16, fill: "#ffffff", stroke: accent, strokeWidth: 2 })}
      ${textBlock(x, y + 137, label, { size: 24, weight: 700, fill: "#111827", maxChars: 15 })}
    </g>`;
}

function useCase(cx, cy, w, h, label, options = {}) {
  const {
    fill = "#ffffff",
    stroke = "#334155",
    accent = "#2563eb",
  } = options;
  return `
    <g>
      <ellipse cx="${cx}" cy="${cy}" rx="${w / 2}" ry="${h / 2}" fill="${fill}" stroke="${stroke}" stroke-width="2.4"/>
      <ellipse cx="${cx - w / 2 + 14}" cy="${cy}" rx="4" ry="${Math.max(18, h / 2 - 10)}" fill="${accent}" opacity="0.85"/>
      ${textBlock(cx, cy, label, { size: 22, weight: 650, fill: "#0f172a", maxChars: 22 })}
    </g>`;
}

function pkg(x, y, w, h, title, color) {
  return `
    <g>
      ${roundedRect(x, y, w, h, { r: 22, fill: "#ffffff", stroke: color, strokeWidth: 2.5 })}
      <rect x="${x}" y="${y}" width="${w}" height="54" rx="22" fill="${color}" opacity="0.12"/>
      ${textBlock(x + 24, y + 35, title, { size: 25, weight: 800, fill: color, anchor: "start", maxChars: 32 })}
    </g>`;
}

function useCaseSvg() {
  const nodes = [];
  nodes.push(`
  <svg xmlns="http://www.w3.org/2000/svg" width="2560" height="1440" viewBox="0 0 2560 1440">
    <defs>
      <marker id="arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b"/>
      </marker>
      <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#0f172a" flood-opacity="0.12"/>
      </filter>
    </defs>
    <rect width="2560" height="1440" fill="#f8fafc"/>
    <rect x="36" y="36" width="2488" height="1368" rx="34" fill="#ffffff" stroke="#e2e8f0" stroke-width="3" filter="url(#softShadow)"/>
    ${textBlock(1280, 90, "Use Case Diagram - Global Hotel Reservation Engine", { size: 40, weight: 850, fill: "#0f172a", maxChars: 80 })}
    ${textBlock(1280, 130, "Guest discovery, verified booking, cancellation, admin management, reports, SQL Server and MongoDB catalog flows", { size: 22, weight: 500, fill: "#475569", maxChars: 130 })}

    ${roundedRect(335, 170, 1885, 1165, { r: 28, fill: "#f8fafc", stroke: "#94a3b8", strokeWidth: 2.5, dash: "10 8" })}
    ${textBlock(1278, 204, "System Boundary", { size: 24, weight: 800, fill: "#334155", maxChars: 50 })}
  `);

  nodes.push(actor(165, 345, "Guest / Visitor", "#2563eb"));
  nodes.push(actor(165, 780, "Authenticated Customer", "#7c3aed"));
  nodes.push(actor(2395, 380, "Admin", "#dc2626"));
  nodes.push(actor(2395, 855, "Email OTP Service", "#d97706"));
  nodes.push(actor(2395, 1145, "Payment Gateway Sandbox", "#059669"));

  nodes.push(pkg(400, 235, 480, 350, "Guest Discovery", "#2563eb"));
  nodes.push(useCase(535, 330, 215, 80, "Browse homepage", { accent: "#2563eb" }));
  nodes.push(useCase(745, 330, 215, 80, "View all hotels", { accent: "#2563eb" }));
  nodes.push(useCase(535, 450, 220, 88, "Search stays by dates and guests", { accent: "#2563eb" }));
  nodes.push(useCase(745, 450, 220, 88, "View stay detail", { accent: "#2563eb" }));
  nodes.push(useCase(640, 545, 315, 78, "Compare catalog tags, images, amenities", { accent: "#2563eb" }));

  nodes.push(pkg(400, 650, 480, 350, "Account", "#7c3aed"));
  nodes.push(useCase(535, 740, 215, 78, "Register account", { accent: "#7c3aed" }));
  nodes.push(useCase(745, 740, 215, 78, "Login", { accent: "#7c3aed" }));
  nodes.push(useCase(535, 860, 220, 86, "View or update profile", { accent: "#7c3aed" }));
  nodes.push(useCase(745, 860, 220, 86, "Change password", { accent: "#7c3aed" }));
  nodes.push(useCase(640, 965, 315, 78, "Request and confirm email OTP", { accent: "#7c3aed" }));

  nodes.push(pkg(960, 235, 535, 655, "Booking", "#0f766e"));
  nodes.push(useCase(1118, 330, 245, 78, "Manual room-type tab", { accent: "#0f766e" }));
  nodes.push(useCase(1340, 330, 245, 78, "Smart Stay Bundle", { accent: "#0f766e" }));
  nodes.push(useCase(1118, 455, 245, 88, "Select room types and quantities", { accent: "#0f766e" }));
  nodes.push(useCase(1340, 455, 245, 88, "Select paid add-on services", { accent: "#0f766e" }));
  nodes.push(useCase(1118, 590, 245, 88, "Review pre-payment popup", { accent: "#0f766e" }));
  nodes.push(useCase(1340, 590, 245, 88, "Create single or batch booking", { accent: "#0f766e" }));
  nodes.push(useCase(1118, 735, 245, 92, "Availability lock and server price", { accent: "#0f766e" }));
  nodes.push(useCase(1340, 735, 245, 92, "Snapshot purchased add-ons", { accent: "#0f766e" }));
  nodes.push(useCase(1230, 850, 310, 78, "Open sandbox payment handoff", { accent: "#0f766e" }));

  nodes.push(pkg(960, 955, 535, 320, "Customer After Booking", "#ea580c"));
  nodes.push(useCase(1118, 1050, 245, 82, "View booking history", { accent: "#ea580c" }));
  nodes.push(useCase(1340, 1050, 245, 82, "Request cancellation quote and OTP", { accent: "#ea580c" }));
  nodes.push(useCase(1118, 1180, 245, 82, "Confirm cancellation OTP", { accent: "#ea580c" }));
  nodes.push(useCase(1340, 1180, 245, 82, "Persist fee and cancelled status", { accent: "#ea580c" }));

  nodes.push(pkg(1585, 235, 560, 1040, "Admin Management", "#dc2626"));
  const adminCases = [
    ["Dashboard overview", 1725, 330],
    ["Manage hotels and Mongo catalog", 1995, 330],
    ["Manage rooms, rates, capacity", 1725, 455],
    ["Manage customer accounts", 1995, 455],
    ["Inspect customer bookings", 1725, 585],
    ["Update booking status", 1995, 585],
    ["Move or upgrade booking room", 1725, 715],
    ["Manage add-on services", 1995, 715],
    ["Manage homepage content", 1725, 845],
    ["View revenue reports", 1995, 845],
  ];
  for (const [label, x, y] of adminCases) {
    nodes.push(useCase(x, y, 250, 86, label, { accent: "#dc2626" }));
  }

  nodes.push(line(283, 345, 430, 330, { stroke: "#94a3b8", marker: "" }));
  nodes.push(line(283, 345, 430, 450, { stroke: "#94a3b8", marker: "" }));
  nodes.push(line(283, 780, 430, 740, { stroke: "#a78bfa", marker: "" }));
  nodes.push(line(283, 780, 430, 860, { stroke: "#a78bfa", marker: "" }));
  nodes.push(line(283, 780, 980, 590, { stroke: "#0f766e", opacity: 0.55, marker: "" }));
  nodes.push(line(283, 780, 990, 1050, { stroke: "#ea580c", opacity: 0.55, marker: "" }));
  nodes.push(line(2278, 380, 2115, 330, { stroke: "#dc2626", opacity: 0.7, marker: "" }));
  nodes.push(line(2278, 380, 2115, 585, { stroke: "#dc2626", opacity: 0.5, marker: "" }));
  nodes.push(line(2278, 380, 2115, 845, { stroke: "#dc2626", opacity: 0.5, marker: "" }));
  nodes.push(line(2278, 855, 795, 965, { stroke: "#d97706", opacity: 0.55, marker: "" }));
  nodes.push(line(2278, 855, 1370, 1050, { stroke: "#d97706", opacity: 0.55, marker: "" }));
  nodes.push(line(2278, 1145, 1395, 850, { stroke: "#059669", opacity: 0.55, marker: "" }));

  nodes.push(elbow([[1118, 370], [1118, 410]], { dash: "7 7", stroke: "#0f766e", opacity: 0.75 }));
  nodes.push(elbow([[1340, 370], [1340, 410]], { dash: "7 7", stroke: "#0f766e", opacity: 0.75 }));
  nodes.push(elbow([[1340, 635], [1340, 685]], { dash: "7 7", stroke: "#0f766e", opacity: 0.75 }));
  nodes.push(elbow([[1230, 775], [1230, 810]], { dash: "7 7", stroke: "#0f766e", opacity: 0.75 }));
  nodes.push(elbow([[1340, 1095], [1340, 1135]], { dash: "7 7", stroke: "#ea580c", opacity: 0.75 }));

  nodes.push(`
    <g>
      ${roundedRect(1110, 1328, 340, 48, { r: 14, fill: "#f1f5f9", stroke: "#cbd5e1" })}
      <line x1="1140" y1="1352" x2="1205" y2="1352" stroke="#64748b" stroke-width="2.5"/>
      ${textBlock(1235, 1358, "actor association", { size: 18, anchor: "start", weight: 600, fill: "#475569", maxChars: 40 })}
      <line x1="1365" y1="1352" x2="1430" y2="1352" stroke="#0f766e" stroke-width="2.5" stroke-dasharray="7 7" marker-end="url(#arrow)"/>
      ${textBlock(1462, 1358, "include", { size: 18, anchor: "start", weight: 600, fill: "#475569", maxChars: 20 })}
    </g>
  `);
  nodes.push("</svg>");
  return nodes.join("\n");
}

function tableBox(x, y, w, title, fields, options = {}) {
  const { accent = "#2563eb", fill = "#ffffff" } = options;
  const rowH = 31;
  const h = 62 + fields.length * rowH + 18;
  let body = `
    <g>
      ${roundedRect(x, y, w, h, { r: 18, fill, stroke: accent, strokeWidth: 2.4 })}
      <rect x="${x}" y="${y}" width="${w}" height="58" rx="18" fill="${accent}"/>
      ${textBlock(x + 22, y + 38, title, { size: 25, weight: 850, fill: "#ffffff", anchor: "start", maxChars: 40 })}
  `;
  fields.forEach((field, index) => {
    const yy = y + 82 + index * rowH;
    const isKey = /\b(PK|FK|UK|FK_LOGICAL)\b/.test(field);
    body += `<text x="${x + 22}" y="${yy}" font-family="Consolas, Menlo, monospace" font-size="20" font-weight="${isKey ? 800 : 500}" fill="${isKey ? "#0f172a" : "#334155"}">${esc(field)}</text>`;
  });
  body += "</g>";
  return { svg: body, h };
}

function connector(x1, y1, x2, y2, label, options = {}) {
  const { color = "#64748b", dash = "", midDx = 0, midDy = 0 } = options;
  const mx = (x1 + x2) / 2 + midDx;
  const my = (y1 + y2) / 2 + midDy;
  return `
    ${line(x1, y1, x2, y2, { stroke: color, strokeWidth: 3, dash, marker: "url(#arrow)" })}
    ${roundedRect(mx - 58, my - 18, 116, 36, { r: 12, fill: "#ffffff", stroke: color, strokeWidth: 1.5 })}
    ${textBlock(mx, my + 6, label, { size: 17, weight: 800, fill: color, maxChars: 20 })}
  `;
}

function erdSvg() {
  const boxes = {};
  const g = [];
  function add(key, x, y, w, title, fields, color) {
    const box = tableBox(x, y, w, title, fields, { accent: color });
    boxes[key] = { x, y, w, h: box.h };
    g.push(box.svg);
  }

  add("HOTELS", 95, 235, 360, "HOTELS", ["HotelID int PK", "City nvarchar", "Name nvarchar"], "#2563eb");
  add("ROOMS", 520, 210, 420, "ROOMS", ["RoomID int PK", "HotelID int FK", "RoomType nvarchar", "BasePrice decimal", "Rate decimal", "MaxGuests int", "Status nvarchar"], "#2563eb");
  add("BOOKINGS", 1010, 180, 450, "BOOKINGS", ["BookingID int PK", "RoomID int FK", "UserID int FK_LOGICAL", "TotalPrice decimal", "BookingDate datetime", "CheckInDate date", "CheckOutDate date", "BookingStatus nvarchar", "CancellationFee decimal", "CancelledAt datetime"], "#0f766e");
  add("CUSTOMERS", 505, 610, 495, "CUSTOMERS", ["CustomerID int PK", "FullName nvarchar", "Email nvarchar UK", "Phone nvarchar", "PasswordHash nvarchar", "Role nvarchar", "EmailVerified bit", "EmailVerificationCodeHash nvarchar", "EmailVerificationExpiresAt datetime", "EmailVerificationRequestedAt datetime", "CreatedAt datetime"], "#7c3aed");
  add("ADD_ON_SERVICES", 1540, 205, 450, "ADD_ON_SERVICES", ["ServiceID int PK", "Name nvarchar", "Description nvarchar", "Price decimal", "Active bit", "CreatedAt datetime"], "#dc2626");
  add("BOOKING_ADD_ON_SERVICES", 1535, 555, 520, "BOOKING_ADD_ON_SERVICES", ["BookingServiceID int PK", "BookingID int FK", "ServiceID int FK", "ServiceName nvarchar", "Price decimal", "Quantity int"], "#dc2626");
  add("BOOKING_CANCELLATION_OTPS", 1030, 825, 545, "BOOKING_CANCELLATION_OTPS", ["CancellationOtpID int PK", "BookingID int FK", "CustomerID int FK_LOGICAL", "CodeHash nvarchar", "ExpiresAt datetime", "RequestedAt datetime", "UsedAt datetime"], "#ea580c");
  add("RATE_CHANGE_LOGS", 90, 590, 390, "RATE_CHANGE_LOGS", ["LogID int PK", "RoomID int FK", "BasePrice decimal", "OldRate decimal", "NewRate decimal", "ChangePercent decimal", "ChangeDirection nvarchar", "ChangeTime datetime"], "#0f766e");
  add("HOTEL_CATALOG", 2090, 230, 395, "HOTEL_CATALOG", ["id string PK", "hotelId int FK_LOGICAL", "city string", "description string", "tags string[]", "amenities string[]", "images string[]"], "#0891b2");
  add("HOMEPAGE_CONFIG", 2050, 650, 435, "HOMEPAGE_CONFIG", ["id string PK", "services embedded[]", "stats embedded[]", "articles embedded[]", "experienceImages embedded[]", "cta embedded"], "#0891b2");

  const b = boxes;
  const connectors = [
    connector(b.HOTELS.x + b.HOTELS.w, b.HOTELS.y + 95, b.ROOMS.x, b.ROOMS.y + 125, "1 : N", { color: "#2563eb" }),
    connector(b.ROOMS.x + b.ROOMS.w, b.ROOMS.y + 140, b.BOOKINGS.x, b.BOOKINGS.y + 150, "1 : N", { color: "#0f766e" }),
    connector(b.CUSTOMERS.x + b.CUSTOMERS.w, b.CUSTOMERS.y + 120, b.BOOKINGS.x + 40, b.BOOKINGS.y + b.BOOKINGS.h, "1 : N", { color: "#7c3aed", dash: "8 7", midDy: 20 }),
    connector(b.BOOKINGS.x + b.BOOKINGS.w, b.BOOKINGS.y + 250, b.BOOKING_ADD_ON_SERVICES.x, b.BOOKING_ADD_ON_SERVICES.y + 80, "1 : N", { color: "#dc2626" }),
    connector(b.ADD_ON_SERVICES.x + 220, b.ADD_ON_SERVICES.y + b.ADD_ON_SERVICES.h, b.BOOKING_ADD_ON_SERVICES.x + 250, b.BOOKING_ADD_ON_SERVICES.y, "1 : N", { color: "#dc2626" }),
    connector(b.BOOKINGS.x + 210, b.BOOKINGS.y + b.BOOKINGS.h, b.BOOKING_CANCELLATION_OTPS.x + 235, b.BOOKING_CANCELLATION_OTPS.y, "1 : N", { color: "#ea580c" }),
    connector(b.CUSTOMERS.x + b.CUSTOMERS.w, b.CUSTOMERS.y + 250, b.BOOKING_CANCELLATION_OTPS.x, b.BOOKING_CANCELLATION_OTPS.y + 175, "1 : N", { color: "#ea580c", dash: "8 7", midDy: 35 }),
    connector(b.ROOMS.x, b.ROOMS.y + 245, b.RATE_CHANGE_LOGS.x + b.RATE_CHANGE_LOGS.w, b.RATE_CHANGE_LOGS.y + 130, "1 : N", { color: "#0f766e" }),
    connector(b.HOTELS.x + b.HOTELS.w, b.HOTELS.y + 45, b.HOTEL_CATALOG.x, b.HOTEL_CATALOG.y + 70, "1 : 0..1", { color: "#0891b2", dash: "8 7", midDy: -90 }),
  ].join("\n");

  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="2560" height="1440" viewBox="0 0 2560 1440">
    <defs>
      <marker id="arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b"/>
      </marker>
      <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#0f172a" flood-opacity="0.12"/>
      </filter>
    </defs>
    <rect width="2560" height="1440" fill="#f8fafc"/>
    <rect x="36" y="36" width="2488" height="1368" rx="34" fill="#ffffff" stroke="#e2e8f0" stroke-width="3" filter="url(#softShadow)"/>
    ${textBlock(1280, 90, "Entity Relationship Diagram - Global Hotel Reservation Engine", { size: 40, weight: 850, fill: "#0f172a", maxChars: 90 })}
    ${textBlock(1280, 130, "SQL Server transactional model plus MongoDB catalog/homepage documents. Dashed links are logical cross-store or code-enforced references.", { size: 22, weight: 500, fill: "#475569", maxChars: 130 })}

    ${roundedRect(65, 170, 1958, 1090, { r: 26, fill: "#f8fafc", stroke: "#bfdbfe", strokeWidth: 2 })}
    ${textBlock(95, 205, "SQL Server - transactional source of truth", { size: 24, weight: 850, fill: "#1d4ed8", anchor: "start", maxChars: 80 })}
    ${roundedRect(2030, 170, 480, 1090, { r: 26, fill: "#f0fdfa", stroke: "#67e8f9", strokeWidth: 2 })}
    ${textBlock(2060, 205, "MongoDB - flexible catalog content", { size: 24, weight: 850, fill: "#0e7490", anchor: "start", maxChars: 60 })}

    ${connectors}
    ${g.join("\n")}

    <g>
      ${roundedRect(820, 1310, 920, 54, { r: 16, fill: "#f8fafc", stroke: "#cbd5e1" })}
      <line x1="850" y1="1338" x2="930" y2="1338" stroke="#64748b" stroke-width="3" marker-end="url(#arrow)"/>
      ${textBlock(955, 1344, "physical FK", { size: 19, weight: 700, fill: "#475569", anchor: "start", maxChars: 20 })}
      <line x1="1100" y1="1338" x2="1180" y2="1338" stroke="#64748b" stroke-width="3" stroke-dasharray="8 7" marker-end="url(#arrow)"/>
      ${textBlock(1205, 1344, "logical/code-enforced reference", { size: 19, weight: 700, fill: "#475569", anchor: "start", maxChars: 40 })}
      ${textBlock(1510, 1344, "PK/FK/UK markers match current schema fields", { size: 19, weight: 700, fill: "#475569", anchor: "start", maxChars: 55 })}
    </g>
  </svg>`;
}

const outputs = [
  ["use-case-diagram.svg", useCaseSvg()],
  ["erd.svg", erdSvg()],
];

for (const [file, svg] of outputs) {
  fs.writeFileSync(path.join(outDir, file), svg.trim() + "\n", "utf8");
}

console.log(outputs.map(([file]) => path.join(outDir, file)).join("\n"));
