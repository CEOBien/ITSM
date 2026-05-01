import { ConfigService } from '@nestjs/config';
export interface SendMailOptions {
    to: string | string[];
    subject: string;
    html: string;
}
export declare class MailService {
    private readonly config;
    private readonly logger;
    private readonly transporter;
    private readonly isConfigured;
    constructor(config: ConfigService);
    send(options: SendMailOptions): Promise<void>;
    renderTemplate(template: string, context: Record<string, string>): string;
}
