import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

export interface SendMailOptions {
  to: string | string[];
  subject: string;
  html: string;
}

/**
 * MailService — gui email qua SMTP (Nodemailer)
 * Trong production: job email duoc day vao BullMQ queue truoc
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null = null;

  /**
   * Gui email khi SMTP_USER + SMTP_PASS hop le va MAIL_ENABLED khong la false.
   * Mac dinh MAIL_ENABLED=true — dat MAIL_ENABLED=false de tat (dev khong muon gui that).
   */
  private readonly isConfigured: boolean;

  constructor(private readonly config: ConfigService) {
    const smtpUser = this.config.get<string>('SMTP_USER', '');
    const smtpPass = this.config.get<string>('SMTP_PASS', '');

    const mailEnabled = this.config.get<string>('MAIL_ENABLED', 'true') === 'true';
    const hasSmtpAuth = smtpUser.length > 0 && smtpPass.length > 0;
    this.isConfigured = mailEnabled && hasSmtpAuth;

    if (this.isConfigured) {
      this.transporter = nodemailer.createTransport({
        host: this.config.get<string>('SMTP_HOST', 'smtp.gmail.com'),
        port: this.config.get<number>('SMTP_PORT', 587),
        secure: false,
        auth: { user: smtpUser, pass: smtpPass },
      });
      this.logger.log('SMTP da duoc cau hinh — email se duoc gui that');
    } else if (!mailEnabled) {
      this.logger.log('Email bi tat (MAIL_ENABLED=false) — moi lenh gui se bi bo qua');
    } else {
      this.logger.log('Email chua cau hinh (thieu SMTP_USER hoac SMTP_PASS) — moi lenh gui se bi bo qua');
    }
  }

  /**
   * Gui email truc tiep.
   * Neu SMTP chua duoc cau hinh, log va return ngay (khong throw).
   */
  async send(options: SendMailOptions): Promise<void> {
    if (!this.isConfigured || !this.transporter) {
      this.logger.debug(`[DEV] Bo qua gui email toi: ${Array.isArray(options.to) ? options.to.join(',') : options.to} — chu de: ${options.subject}`);
      return;
    }

    const from = this.config.get<string>('SMTP_USER', 'noreply@bank.com');
    try {
      await this.transporter.sendMail({
        from: `ITSM System <${from}>`,
        to: Array.isArray(options.to) ? options.to.join(',') : options.to,
        subject: options.subject,
        html: options.html,
      });
      this.logger.log(`Da gui email den: ${Array.isArray(options.to) ? options.to.join(',') : options.to}`);
    } catch (error) {
      this.logger.error('Loi gui email:', error);
      throw error;
    }
  }

  /**
   * Render template voi bien context
   * Thay the {{variable}} bang gia tri tuong ung
   */
  renderTemplate(template: string, context: Record<string, string>): string {
    return template.replace(/\{\{(\w+)\}\}/g, (_, key) => context[key] ?? `{{${key}}}`);
  }
}
