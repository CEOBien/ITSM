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
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChangeAvailableActionDto = exports.ChangeFilterDto = exports.AddChangeCommentDto = exports.CompleteChangeDto = exports.ScheduleChangeDto = exports.VoteChangeDto = exports.UpdateChangeDto = exports.CreateChangeDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const pagination_dto_1 = require("../../../common/dto/pagination.dto");
class CreateChangeDto {
    constructor() {
        this.title = '';
        this.description = '';
        this.typeCode = '';
        this.riskLevel = '';
        this.rollbackPlan = '';
        this.implementationPlan = '';
    }
}
exports.CreateChangeDto = CreateChangeDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Nang cap Core Banking len phien ban 5.2' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(255),
    (0, class_transformer_1.Transform)(({ value }) => value?.trim()),
    __metadata("design:type", String)
], CreateChangeDto.prototype, "title", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Mo ta chi tiet thay doi...' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateChangeDto.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Loai change (doc tu CHANGE_TYPE lookup)', example: 'NORMAL' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateChangeDto.prototype, "typeCode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Muc do rui ro (doc tu RISK_LEVEL lookup)', example: 'MEDIUM' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateChangeDto.prototype, "riskLevel", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ke hoach hoan nguyen neu that bai' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateChangeDto.prototype, "rollbackPlan", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ke hoach trien khai chi tiet' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateChangeDto.prototype, "implementationPlan", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'UUID don vi phu trach' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateChangeDto.prototype, "orgUnitId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Thoi diem du kien trien khai', example: '2026-04-20T10:00:00Z' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreateChangeDto.prototype, "scheduledAt", void 0);
class UpdateChangeDto extends (0, swagger_1.PartialType)(CreateChangeDto) {
}
exports.UpdateChangeDto = UpdateChangeDto;
class VoteChangeDto {
    constructor() {
        this.vote = 'APPROVE';
    }
}
exports.VoteChangeDto = VoteChangeDto;
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ['APPROVE', 'REJECT'], description: 'Ket qua vote' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], VoteChangeDto.prototype, "vote", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Ghi chu ly do' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], VoteChangeDto.prototype, "comment", void 0);
class ScheduleChangeDto {
    constructor() {
        this.scheduledAt = '';
    }
}
exports.ScheduleChangeDto = ScheduleChangeDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Thoi diem trien khai', example: '2026-04-20T10:00:00Z' }),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], ScheduleChangeDto.prototype, "scheduledAt", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ScheduleChangeDto.prototype, "note", void 0);
class CompleteChangeDto {
}
exports.CompleteChangeDto = CompleteChangeDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Ghi chu ket qua trien khai' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(2000),
    __metadata("design:type", String)
], CompleteChangeDto.prototype, "note", void 0);
class AddChangeCommentDto {
    constructor() {
        this.content = '';
    }
}
exports.AddChangeCommentDto = AddChangeCommentDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(5000),
    (0, class_transformer_1.Transform)(({ value }) => value?.trim()),
    __metadata("design:type", String)
], AddChangeCommentDto.prototype, "content", void 0);
class ChangeFilterDto extends pagination_dto_1.PaginationDto {
}
exports.ChangeFilterDto = ChangeFilterDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ChangeFilterDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ChangeFilterDto.prototype, "typeCode", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ChangeFilterDto.prototype, "riskLevel", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], ChangeFilterDto.prototype, "createdBy", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ChangeFilterDto.prototype, "search", void 0);
class ChangeAvailableActionDto {
}
exports.ChangeAvailableActionDto = ChangeAvailableActionDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Trang thai dich cua transition' }),
    __metadata("design:type", String)
], ChangeAvailableActionDto.prototype, "toStatus", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Nhan hien thi action' }),
    __metadata("design:type", String)
], ChangeAvailableActionDto.prototype, "label", void 0);
//# sourceMappingURL=change.dto.js.map