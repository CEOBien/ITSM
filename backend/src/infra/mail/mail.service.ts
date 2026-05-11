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
      this.logger.log('SMTP đã được cấu hình — email sẽ được gửi thật');
    } else if (!mailEnabled) {
      this.logger.log('Email bị tắt (MAIL_ENABLED=false) — mọi lệnh gửi sẽ bị bỏ qua');
    } else {
      this.logger.log('Email chưa cấu hình (thiếu SMTP_USER hoặc SMTP_PASS) — mọi lệnh gửi sẽ bị bỏ qua');
    }
  }

  /**
   * Gui email truc tiep.
   * Neu SMTP chua duoc cau hinh, log va return ngay (khong throw).
   */
  async send(options: SendMailOptions): Promise<void> {
    if (!this.isConfigured || !this.transporter) {
      this.logger.debug(`[DEV] Bỏ qua gửi email tới: ${Array.isArray(options.to) ? options.to.join(',') : options.to} — chủ đề: ${options.subject}`);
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
      this.logger.log(`Đã gửi email đến: ${Array.isArray(options.to) ? options.to.join(',') : options.to}`);
    } catch (error) {
      this.logger.error('Lỗi gửi email:', error);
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
