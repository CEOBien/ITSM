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
exports.IncidentFilterDto = exports.AvailableActionDto = exports.AddCommentDto = exports.TransferGroupDto = exports.TakeIncidentDto = exports.ResolveIncidentDto = exports.TransitionIncidentDto = exports.AssignIncidentDto = exports.UpdateIncidentDto = exports.CreateIncidentDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const pagination_dto_1 = require("../../../common/dto/pagination.dto");
class CreateIncidentDto {
    constructor() {
        this.title = '';
        this.description = '';
        this.impactCode = '';
        this.urgencyCode = '';
        this.categoryCode = '';
    }
}
exports.CreateIncidentDto = CreateIncidentDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Core Banking bi loi dang nhap' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(255),
    (0, class_transformer_1.Transform)(({ value }) => value?.trim()),
    __metadata("design:type", String)
], CreateIncidentDto.prototype, "title", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Nguoi dung khong the dang nhap vao he thong Core Banking tu 10h sang.' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_transformer_1.Transform)(({ value }) => value?.trim()),
    __metadata("design:type", String)
], CreateIncidentDto.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ma muc do anh huong (doc tu lookup_values GROUP=IMPACT_LEVEL)', example: 'HIGH' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateIncidentDto.prototype, "impactCode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ma muc do khan cap (doc tu lookup_values GROUP=URGENCY_LEVEL)', example: 'HIGH' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateIncidentDto.prototype, "urgencyCode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ma danh muc su co (doc tu lookup_values GROUP=CATEGORY)', example: 'CORE_BANKING' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateIncidentDto.prototype, "categoryCode", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'UUID nhom duoc phan cong xu ly' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateIncidentDto.prototype, "assignedGroupId", void 0);
class UpdateIncidentDto extends (0, swagger_1.PartialType)(CreateIncidentDto) {
}
exports.UpdateIncidentDto = UpdateIncidentDto;
class AssignIncidentDto {
    constructor() {
        this.assignedGroupId = '';
    }
}
exports.AssignIncidentDto = AssignIncidentDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'UUID nhom duoc phan cong' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], AssignIncidentDto.prototype, "assignedGroupId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'UUID ca nhan duoc phan cong' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], AssignIncidentDto.prototype, "assignedUserId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], AssignIncidentDto.prototype, "note", void 0);
class TransitionIncidentDto {
    constructor() {
        this.toStatus = '';
    }
}
exports.TransitionIncidentDto = TransitionIncidentDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Trang thai moi muon chuyen den', example: 'IN_PROGRESS' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], TransitionIncidentDto.prototype, "toStatus", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Ghi chu ly do chuyen trang thai' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], TransitionIncidentDto.prototype, "note", void 0);
class ResolveIncidentDto {
    constructor() {
        this.resolutionNote = '';
    }
}
exports.ResolveIncidentDto = ResolveIncidentDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ghi chu ket qua giai quyet' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(2000),
    __metadata("design:type", String)
], ResolveIncidentDto.prototype, "resolutionNote", void 0);
class TakeIncidentDto {
}
exports.TakeIncidentDto = TakeIncidentDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Ghi chu khi tiep nhan xu ly' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], TakeIncidentDto.prototype, "note", void 0);
class TransferGroupDto {
    constructor() {
        this.groupId = '';
    }
}
exports.TransferGroupDto = TransferGroupDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'UUID nhom moi chuyen sang' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], TransferGroupDto.prototype, "groupId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Ly do chuyen nhom' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], TransferGroupDto.prototype, "note", void 0);
class AddCommentDto {
    constructor() {
        this.content = '';
    }
}
exports.AddCommentDto = AddCommentDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(5000),
    (0, class_transformer_1.Transform)(({ value }) => value?.trim()),
    __metadata("design:type", String)
], AddCommentDto.prototype, "content", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'True = ghi chu noi bo, user bao cao khong thay' }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Boolean)
], AddCommentDto.prototype, "isInternal", void 0);
class AvailableActionDto {
    constructor() {
        this.type = 'TRANSITION';
        this.label = '';
    }
}
exports.AvailableActionDto = AvailableActionDto;
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ['TRANSITION', 'TAKE', 'TRANSFER'] }),
    __metadata("design:type", String)
], AvailableActionDto.prototype, "type", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Trang thai dich khi type=TRANSITION hoac TAKE' }),
    __metadata("design:type", String)
], AvailableActionDto.prototype, "toStatus", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Nhan hien thi (lay tu workflow_config.label hoac dinh nghia san)' }),
    __metadata("design:type", String)
], AvailableActionDto.prototype, "label", void 0);
class IncidentFilterDto extends pagination_dto_1.PaginationDto {
}
exports.IncidentFilterDto = IncidentFilterDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], IncidentFilterDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], IncidentFilterDto.prototype, "priorityCode", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], IncidentFilterDto.prototype, "categoryCode", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], IncidentFilterDto.prototype, "assignedGroupId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], IncidentFilterDto.prototype, "assignedUserId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], IncidentFilterDto.prototype, "search", void 0);
//# sourceMappingURL=incident.dto.js.map