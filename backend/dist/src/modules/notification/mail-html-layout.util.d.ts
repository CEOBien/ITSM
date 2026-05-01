export declare function escapeHtml(s: string): string;
export declare function nl2brEscaped(s: string): string;
export type BilingualMailRow = {
    labelVi: string;
    labelEn: string;
    valueHtml: string;
};
export declare function buildBilingualDetailTable(headerTicketId: string | undefined, rows: BilingualMailRow[]): string;
export interface StandardMailDocumentParams {
    accentColor: string;
    bannerTitleVi: string;
    bannerTitleEn: string;
    recipientDisplayName?: string;
    introVi: string;
    introEn: string;
    tableHtml: string;
    noteVi?: string;
    noteEn?: string;
    actionUrl?: string;
    actionLabelVi?: string;
    actionLabelEn?: string;
}
export declare function buildStandardMailDocument(p: StandardMailDocumentParams): string;
export declare function buildRuleBasedNotificationEmailHtml(params: {
    recipientFullName?: string;
    context: Record<string, string>;
    bodyPlain: string;
}): string;
