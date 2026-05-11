"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var MailService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.MailService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const nodemailer = require("nodemailer");
let MailService = MailService_1 = class MailService {
    constructor(config) {
        this.config = config;
        this.logger = new common_1.Logger(MailService_1.name);
        this.transporter = null;
        const smtpUser = this.config.get('SMTP_USER', '');
        const smtpPass = this.config.get('SMTP_PASS', '');
        const mailEnabled = this.config.get('MAIL_ENABLED', 'true') === 'true';
        const hasSmtpAuth = smtpUser.length > 0 && smtpPass.length > 0;
        this.isConfigured = mailEnabled && hasSmtpAuth;
        if (this.isConfigured) {
            this.transporter = nodemailer.createTransport({
                host: this.config.get('SMTP_HOST', 'smtp.gmail.com'),
                port: this.config.get('SMTP_PORT', 587),
                secure: false,
                auth: { user: smtpUser, pass: smtpPass },
            });
            this.logger.log('SMTP đã được cấu hình — email sẽ được gửi thật');
        }
        else if (!mailEnabled) {
            this.logger.log('Email bị tắt (MAIL_ENABLED=false) — mọi lệnh gửi sẽ bị bỏ qua');
        }
        else {
            this.logger.log('Email chưa cấu hình (thiếu SMTP_USER hoặc SMTP_PASS) — mọi lệnh gửi sẽ bị bỏ qua');
        }
    }
    async send(options) {
        if (!this.isConfigured || !this.transporter) {
            this.logger.debug(`[DEV] Bỏ qua gửi email tới: ${Array.isArray(options.to) ? options.to.join(',') : options.to} — chủ đề: ${options.subject}`);
            return;
        }
        const from = this.config.get('SMTP_USER', 'noreply@bank.com');
        try {
            await this.transporter.sendMail({
                from: `ITSM System <${from}>`,
                to: Array.isArray(options.to) ? options.to.join(',') : options.to,
                subject: options.subject,
                html: options.html,
            });
            this.logger.log(`Đã gửi email đến: ${Array.isArray(options.to) ? options.to.join(',') : options.to}`);
        }
        catch (error) {
            this.logger.error('Lỗi gửi email:', error);
            throw error;
        }
    }
    renderTemplate(template, context) {
        return template.replace(/\{\{(\w+)\}\}/g, (_, key) => context[key] ?? `{{${key}}}`);
    }
};
exports.MailService = MailService;
exports.MailService = MailService = MailService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], MailService);
//# sourceMappingURL=mail.service.js.map