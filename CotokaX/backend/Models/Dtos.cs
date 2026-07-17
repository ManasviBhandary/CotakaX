using System;

namespace CotokaX.Api.Models
{
    public record LoginRequest(string Username, string Password);

    public record RegisterRequest(string Username, string Email, string Password, int RoleId);

    public record MfaVerifyRequest(string Email, string Code);

    public record UserDto(int Id, string Username, string Email, string RoleName, bool IsMfaEnabled);

    public record AuthResponse(string Token, UserDto User, string? MfaQrCode = null);

    public class DeviceUpsertDto
    {
        public string SerialNumber { get; set; } = string.Empty;
        public string AssetTag { get; set; } = string.Empty;
        public string Model { get; set; } = string.Empty;
        public string Manufacturer { get; set; } = string.Empty;
        public string CPU { get; set; } = string.Empty;
        public string RAM { get; set; } = string.Empty;
        public string Storage { get; set; } = string.Empty;
        public string OSVersion { get; set; } = string.Empty;
        public decimal Cost { get; set; }
        public string Location { get; set; } = "HQ";
        public string Status { get; set; } = "Procurement";
        public int? AssignedEmployeeId { get; set; }
    }

    public record DeviceAssignmentDto(int DeviceId, int EmployeeId, string? Notes);

    public record SoftwareInstallRequest(int DeviceId, int SoftwarePackageId);

    public record TicketCreateDto(string Title, string Description, int CreatedById, string Priority);

    public record TicketUpdateDto(string Status, int? AssignedToId, string? ResolutionNotes);

    public record AutopilotRegisterDto(string SerialNumber, string Model, string Manufacturer, string ProfileName);

    public record AutopilotSimulateRequest(int DeviceId, string ProfileName);

    public record AiQuestionRequest(string Question);

    public class AiResponse
    {
        public string Answer { get; set; } = string.Empty;
        public object? Data { get; set; }
    }
}
