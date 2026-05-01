/**
 * Layout HTML email thong bao — kieu bang 2 cot song ngu (VI/EN), giong mau cong viec ngan hang.
 * Chi dung inline style de tuong thich client email.
 */

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Xuong dong plain text -> <br> (sau khi escape) */
export function nl2brEscaped(s: string): string {
  return escapeHtml(s).replace(/\r\n/g, '\n').replace(/\n/g, '<br/>');
}

export type BilingualMailRow = { labelVi: string; labelEn: string; valueHtml: string };

const BORDER = '#e8c4a8';
const CELL_LABEL_BG = '#fff5eb';
const CELL_VALUE_BG = '#fffefd';
const HEADER_BAND = '#fde8dc';

/**
 * Bang chi tiet: hang dau (tuy chon) la ma phieu full-width, cac hang label song ngu | gia tri
 */
export function buildBilingualDetailTable(
  headerTicketId: string | undefined,
  rows: BilingualMailRow[],
): string {
  const headerRow =
    headerTicketId && headerTicketId.trim().length > 0
      ? `<tr>
  <td colspan="2" style="padding:12px 14px;background:${HEADER_BAND};font-weight:700;font-size:15px;border:1px solid ${BORDER};color:#1e293b">
    ${escapeHtml(headerTicketId.trim())}
  </td>
</tr>`
      : '';

  const bodyRows = rows
    .map(
      (r) => `<tr>
  <td style="padding:10px 12px;border:1px solid ${BORDER};background:${CELL_LABEL_BG};width:42%;vertical-align:top;font-size:13px;line-height:1.45">
    <div style="font-weight:600;color:#0f172a">${escapeHtml(r.labelVi)}</div>
    <div style="font-size:11px;color:#64748b;margin-top:2px">${escapeHtml(r.labelEn)}</div>
  </td>
  <td style="padding:10px 12px;border:1px solid ${BORDER};background:${CELL_VALUE_BG};vertical-align:top;font-size:13px;line-height:1.5;color:#334155">${r.valueHtml}</td>
</tr>`,
    )
    .join('');

  return `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:0 0 20px">${headerRow}${bodyRows}</table>`;
}

export interface StandardMailDocumentParams {
  /** Mau than banner (vd SLA vang / do, incident xanh) */
  accentColor: string;
  bannerTitleVi: string;
  bannerTitleEn: string;
  /** Ten nguoi nhan (ho trong) — hien thi sau "Kinh gui" */
  recipientDisplayName?: string;
  introVi: string;
  introEn: string;
  tableHtml: string;
  /** Doan ghi chu SLA / huong dan (2 dong VI + EN) */
  noteVi?: string;
  noteEn?: string;
  actionUrl?: string;
  actionLabelVi?: string;
  actionLabelEn?: string;
}

/**
 * Vo boc chuan: chao song ngu, bang, ghi chu, nut hanh dong, chan khong tra loi
 */
export function buildStandardMailDocument(p: StandardMailDocumentParams): string {
  const name = (p.recipientDisplayName ?? '').trim();
  const greetVi = name ? `Kính gửi Anh/Chị <strong>${escapeHtml(name)}</strong>!` : 'Kính gửi Anh/Chị!';
  const greetEn = name ? `Dear <strong>${escapeHtml(name)}</strong>,` : 'Dear Sir/Madam,';

  const noteBlock =
    p.noteVi || p.noteEn
      ? `<p style="margin:16px 0 0;font-size:13px;line-height:1.55;color:#475569">
  ${p.noteVi ? `${escapeHtml(p.noteVi)}<br/>` : ''}
  ${p.noteEn ? `<span style="color:#64748b">${escapeHtml(p.noteEn)}</span>` : ''}
</p>`
      : '';

  const actionBlock =
    p.actionUrl && p.actionLabelVi
      ? `<p style="margin:22px 0 0">
  <a href="${escapeHtml(p.actionUrl)}" style="display:inline-block;background:${p.accentColor};color:#fff;text-decoration:none;padding:11px 20px;border-radius:6px;font-size:14px;font-weight:600">
    ${escapeHtml(p.actionLabelVi)}
  </a>
  ${p.actionLabelEn ? `<br/><span style="font-size:11px;color:#94a3b8;margin-top:6px;display:inline-block">${escapeHtml(p.actionLabelEn)}</span>` : ''}
</p>`
      : '';

  const footerVi = 'Gửi từ Hệ thống ITSM — Cổng quản trị dịch vụ. Vui lòng không trả lời email này.';
  const footerEn =
    'Sent from ITSM — Service Management Portal. Please do not reply to this email.';

  return `<!DOCTYPE html>
<html lang="vi">
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;font-family:Arial,Helvetica,sans-serif;background:#f1f5f9;padding:28px 16px;color:#0f172a">
  <div style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 2px 12px rgba(15,23,42,.08)">
    <div style="background:${p.accentColor};padding:18px 22px;color:#fff">
      <div style="font-size:17px;font-weight:700;line-height:1.3">${escapeHtml(p.bannerTitleVi)}</div>
      <div style="font-size:12px;opacity:.92;margin-top:4px">${escapeHtml(p.bannerTitleEn)}</div>
    </div>
    <div style="padding:22px 24px 26px">
      <p style="margin:0 0 6px;font-size:14px;line-height:1.55">${greetVi}</p>
      <p style="margin:0 0 18px;font-size:12px;color:#64748b;line-height:1.5">${greetEn}</p>
      <p style="margin:0 0 14px;font-size:14px;line-height:1.55">${escapeHtml(p.introVi)}</p>
      <p style="margin:0 0 18px;font-size:12px;color:#64748b;line-height:1.5">${escapeHtml(p.introEn)}</p>
      ${p.tableHtml}
      ${noteBlock}
      ${actionBlock}
      <hr style="border:none;border-top:1px solid #e2e8f0;margin:28px 0 16px"/>
      <p style="margin:0;font-size:11px;line-height:1.5;color:#94a3b8">${escapeHtml(footerVi)}</p>
      <p style="margin:6px 0 0;font-size:11px;line-height:1.5;color:#94a3b8">${escapeHtml(footerEn)}</p>
    </div>
  </div>
</body>
</html>`;
}

/** Thu tu hien thi field tu context rule (chi them hang neu co gia tri) */
const CONTEXT_FIELD_DEFS: { key: string; labelVi: string; labelEn: string }[] = [
  { key: 'ticket_no', labelVi: 'Mã ticket', labelEn: 'Ticket ID' },
  { key: 'cr_no', labelVi: 'Mã yêu cầu thay đổi', labelEn: 'Change request ID' },
  { key: 'title', labelVi: 'Tiêu đề', labelEn: 'Title' },
  { key: 'from_status', labelVi: 'Trạng thái trước', labelEn: 'Previous status' },
  { key: 'to_status', labelVi: 'Trạng thái', labelEn: 'Status' },
  { key: 'entity_type', labelVi: 'Loại phiếu', labelEn: 'Record type' },
  { key: 'entity_id', labelVi: 'ID hệ thống', labelEn: 'System ID' },
  { key: 'result', labelVi: 'Kết quả', labelEn: 'Result' },
  { key: 'priority', labelVi: 'Ưu tiên', labelEn: 'Priority' },
  { key: 'sla_due', labelVi: 'Hạn SLA', labelEn: 'SLA due' },
  { key: 'minutes_remaining', labelVi: 'Thời gian còn lại (phút)', labelEn: 'Time remaining (minutes)' },
  { key: 'change_type', labelVi: 'Loại thay đổi', labelEn: 'Change type' },
  { key: 'risk_level', labelVi: 'Mức rủi ro', labelEn: 'Risk level' },
  { key: 'scheduled_at', labelVi: 'Lịch triển khai', labelEn: 'Scheduled deployment' },
  { key: 'reason', labelVi: 'Lý do', labelEn: 'Reason' },
  { key: 'assigned_group', labelVi: 'Nhóm xử lý', labelEn: 'Assignment group' },
  { key: 'resolution_note', labelVi: 'Ghi chú xử lý', labelEn: 'Resolution note' },
  { key: 'user_name', labelVi: 'Người nhận', labelEn: 'Recipient' },
];

/**
 * Email HTML cho notification rule (DB template) — bang dong + noi dung template da render
 */
export function buildRuleBasedNotificationEmailHtml(params: {
  recipientFullName?: string;
  context: Record<string, string>;
  bodyPlain: string;
}): string {
  const ctx = params.context;
  const headerId = (ctx['ticket_no'] ?? ctx['cr_no'] ?? ctx['entity_id'] ?? '').trim() || undefined;

  const rows: BilingualMailRow[] = [];

  for (const def of CONTEXT_FIELD_DEFS) {
    const raw = ctx[def.key];
    if (raw === undefined || raw === null || String(raw).trim() === '') continue;
    const trimmed = String(raw).trim();
    if (headerId && trimmed === headerId) continue;
    rows.push({
      labelVi: def.labelVi,
      labelEn: def.labelEn,
      valueHtml: escapeHtml(trimmed),
    });
  }

  rows.push({
    labelVi: 'Nội dung thông báo',
    labelEn: 'Notification content',
    valueHtml: nl2brEscaped(params.bodyPlain),
  });

  const table = buildBilingualDetailTable(headerId, rows);

  return buildStandardMailDocument({
    accentColor: '#0f766e',
    bannerTitleVi: 'Thông báo — Hệ thống ITSM',
    bannerTitleEn: 'Notification — ITSM Service Portal',
    recipientDisplayName: params.recipientFullName,
    introVi: 'Hệ thống gửi thông báo sau:',
    introEn: 'The system sends the following notification:',
    tableHtml: table,
    noteVi:
      'Anh/Chị vui lòng đăng nhập cổng ITSM để xử lý đúng hạn theo SLA/quy trình áp dụng.',
    noteEn: 'Please log in to the ITSM portal to act within the applicable SLA and workflow.',
  });
}
