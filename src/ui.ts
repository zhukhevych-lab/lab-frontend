/**
 * ЛР5 — Сценарій Б: XSS виправлення
 *
 * БУЛО (вразливо): row.innerHTML = `...<td>${user.name}</td>...`
 *   → браузер інтерпретує вміст як HTML, XSS можливий.
 *
 * СТАЛО (безпечно): DOM API + element.textContent = значення
 *   → дані стають текстовим вузлом, ніколи не інтерпретуються як HTML.
 *
 * Правило: структурні теги (td, span, button) — через innerHTML/createElement,
 *          USER DATA (name, email, comments, notes) — виключно через textContent.
 */

import type { AccessRequest } from "./dtos/index";
import type { ApiError } from "./dtos/index";
import type { User, Approval } from "./apiClient";

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Безпечне встановлення тексту — ніколи не HTML */
function setText(el: Element, text: string): void {
  el.textContent = text;
}

/** Створити td з текстовим вмістом (user data — безпечно) */
function td(text: string): HTMLTableCellElement {
  const cell = document.createElement("td");
  cell.textContent = text; // ← textContent, не innerHTML
  return cell;
}

/** Створити td з HTML-структурою (статичний шаблон, без user data) */
function tdHtml(html: string): HTMLTableCellElement {
  const cell = document.createElement("td");
  cell.innerHTML = html; // допустимо — тільки статичний HTML без user input
  return cell;
}

// ─── UI утиліти ─────────────────────────────────────────────────────────────

export function showNotice(text: string, type: "success" | "error"): void {
  const el = document.getElementById("notice")!;
  // Системне повідомлення — не user data, але для безпеки теж textContent
  el.textContent = text;
  el.className = `notice ${type}`;
  setTimeout(() => {
    el.textContent = "";
    el.className = "notice";
  }, 4000);
}

export function setListStatus(
  elId: string,
  status: "loading" | "empty" | "error" | "success",
  error?: ApiError,
): void {
  const el = document.getElementById(elId)!;
  if (status === "loading") el.textContent = "Завантаження...";
  else if (status === "empty") el.textContent = "Записів поки немає.";
  else if (status === "error")
    el.textContent = `Помилка: ${error?.message ?? "невідома"}`;
  else el.textContent = "";
}

export function setFormEnabled(btnId: string, enabled: boolean): void {
  (document.getElementById(btnId) as HTMLButtonElement).disabled = !enabled;
}

export function showCancelBtn(btnId: string, show: boolean): void {
  (document.getElementById(btnId) as HTMLButtonElement).style.display = show
    ? "inline-block"
    : "none";
}

export function setFormTitle(elId: string, title: string): void {
  // Назва форми — не user data, але textContent — хороша звичка
  document.getElementById(elId)!.textContent = title;
}

export function showFieldError(elId: string, text: string): void {
  document.getElementById(elId)!.textContent = text;
}

export function clearFieldError(elId: string): void {
  document.getElementById(elId)!.textContent = "";
}

export function markInvalid(id: string): void {
  document.getElementById(id)?.classList.add("invalid");
}

export function clearInvalid(): void {
  document.querySelectorAll(".invalid").forEach((el) => el.classList.remove("invalid"));
}

export function renderUserOptions(selectId: string, users: User[], currentValue?: string): void {
  const select = document.getElementById(selectId) as HTMLSelectElement;
  const prev = currentValue ?? select.value;
  select.innerHTML = "";

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Оберіть користувача"; // textContent — безпечно
  select.appendChild(placeholder);

  users.forEach((u) => {
    const opt = document.createElement("option");
    opt.value = String(u.id);
    // ЛР5: user.name та user.email — textContent, не шаблонний рядок в innerHTML
    opt.textContent = `${u.name} (${u.email})`;
    select.appendChild(opt);
  });

  if (prev) select.value = prev;
}

export function renderRequestOptions(selectId: string, requests: AccessRequest[]): void {
  const select = document.getElementById(selectId) as HTMLSelectElement;
  select.innerHTML = "";

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Оберіть заявку";
  select.appendChild(placeholder);

  requests.forEach((r) => {
    const opt = document.createElement("option");
    opt.value = String(r.id);
    const dateStr = r.date ? new Date(r.date).toLocaleDateString("uk-UA") : "—";
    // accessType — з allowlist на бекенді, але textContent все одно безпечніше
    opt.textContent = `#${r.id} | ${r.accessType} | ${dateStr} | ${r.status}`;
    select.appendChild(opt);
  });
}

// ─── Таблиці ─────────────────────────────────────────────────────────────────

/**
 * ЛР5 — Сценарій Б: XSS виправлення
 * Рядок таблиці користувачів будується через DOM API + textContent
 * БУЛО: row.innerHTML = `<td>${u.name}</td><td>${u.email}</td>...`
 * СТАЛО: кожне поле встановлюється через textContent
 */
export function renderUsersTable(
  items: User[],
  onEdit: (id: number) => void,
  onDelete: (id: number) => void,
): void {
  const tbody = document.getElementById("userTableBody")!;
  tbody.innerHTML = ""; // очищення tbody — не user data, безпечно

  items.forEach((u, index) => {
    const row = document.createElement("tr");
    const dateStr = u.createdAt ? new Date(u.createdAt).toLocaleString("uk-UA") : "—";

    // ─── Структурні комірки (статичний вміст) ───
    row.appendChild(td(String(index + 1)));
    row.appendChild(td(u.name));   // ← textContent всередині td()
    row.appendChild(td(u.email));  // ← textContent
    row.appendChild(td(dateStr));  // ← textContent

    // ─── Комірка з кнопками (статична структура, без user data) ───
    const actionCell = document.createElement("td");
    const editBtn = document.createElement("button");
    editBtn.className = "action-btn edit";
    editBtn.textContent = "Ред."; // статичний текст
    editBtn.addEventListener("click", () => onEdit(u.id));

    const delBtn = document.createElement("button");
    delBtn.className = "action-btn delete";
    delBtn.textContent = "Вид.";
    delBtn.addEventListener("click", () => onDelete(u.id));

    actionCell.appendChild(editBtn);
    actionCell.appendChild(delBtn);
    row.appendChild(actionCell);

    tbody.appendChild(row);
  });
}

/**
 * ЛР5 — Сценарій Б: XSS виправлення
 * item.comments — user input, потенційно містить HTML/JS
 * БУЛО: row.innerHTML = `...<td>${item.comments}</td>...`
 * СТАЛО: td(item.comments) → textContent всередині
 */
export function renderRequestsTable(
  items: AccessRequest[],
  users: User[],
  onEdit: (id: number) => void,
  onDelete: (id: number) => void,
): void {
  const tbody = document.getElementById("requestTableBody")!;
  tbody.innerHTML = "";

  items.forEach((item, index) => {
    const user = users.find((u) => u.id === item.userId);
    const userName = user ? user.name : `ID: ${item.userId}`;
    const dateStr = item.date ? new Date(item.date).toLocaleDateString("uk-UA") : "—";

    const row = document.createElement("tr");

    row.appendChild(td(String(index + 1)));
    row.appendChild(td(`#${item.id}`));
    row.appendChild(td(userName));               // user.name → textContent
    row.appendChild(td(dateStr));
    row.appendChild(td(item.accessType ?? "—")); // з allowlist, але все одно textContent
    row.appendChild(td(item.comments ?? "—")); // ← КРИТИЧНО: user input → textContent

    // Статус — badge (статична структура)
    const statusCell = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = `status-badge status-${item.status}`;
    badge.textContent = item.status ?? "—"; // textContent — не innerHTML
    statusCell.appendChild(badge);
    row.appendChild(statusCell);

    // Кнопки дій
    const actionCell = document.createElement("td");
    const editBtn = document.createElement("button");
    editBtn.className = "action-btn edit";
    editBtn.textContent = "Ред.";
    editBtn.addEventListener("click", () => onEdit(item.id));

    const delBtn = document.createElement("button");
    delBtn.className = "action-btn delete";
    delBtn.textContent = "Вид.";
    delBtn.addEventListener("click", () => onDelete(item.id));

    actionCell.appendChild(editBtn);
    actionCell.appendChild(delBtn);
    row.appendChild(actionCell);

    tbody.appendChild(row);
  });
}

/**
 * ЛР5 — Сценарій Б: XSS виправлення
 * item.notes — user input → textContent
 */
export function renderApprovalsTable(
  items: Approval[],
  users: User[],
  onDelete: (id: number) => void,
): void {
  const tbody = document.getElementById("approvalTableBody")!;
  tbody.innerHTML = "";

  items.forEach((item, index) => {
    const approver = users.find((u) => u.id === item.approverId);
    const approverName = approver ? approver.name : `ID: ${item.approverId}`;
    const dateStr = item.createdAt ? new Date(item.createdAt).toLocaleString("uk-UA") : "—";

    const row = document.createElement("tr");

    row.appendChild(td(String(index + 1)));
    row.appendChild(td(`#${item.accessRequestId}`));
    row.appendChild(td(approverName));   // user.name → textContent

    // Рішення — badge
    const decisionCell = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = `status-badge status-${item.decision}`;
    badge.textContent = item.decision;   // textContent
    decisionCell.appendChild(badge);
    row.appendChild(decisionCell);

    row.appendChild(td(item.notes ?? "—")); // ← КРИТИЧНО: user input → textContent
    row.appendChild(td(dateStr));

    const actionCell = document.createElement("td");
    const delBtn = document.createElement("button");
    delBtn.className = "action-btn delete";
    delBtn.textContent = "Вид.";
    delBtn.addEventListener("click", () => onDelete(item.id));
    actionCell.appendChild(delBtn);
    row.appendChild(actionCell);

    tbody.appendChild(row);
  });
}