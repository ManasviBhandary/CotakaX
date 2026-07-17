using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace CotokaX.Api.Models
{
    public class User
    {
        public int Id { get; set; }
        [Required]
        public string Username { get; set; } = string.Empty;
        [Required]
        public string Email { get; set; } = string.Empty;
        [JsonIgnore]
        public string PasswordHash { get; set; } = string.Empty;
        public int RoleId { get; set; }
        public Role? Role { get; set; }
        public bool IsMfaEnabled { get; set; } = false;
        public string? MfaSecret { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }

    public class Role
    {
        public int Id { get; set; }
        [Required]
        public string Name { get; set; } = string.Empty; // Admin, ITManager, Technician, Employee
    }

    public class Department
    {
        public int Id { get; set; }
        [Required]
        public string Name { get; set; } = string.Empty;
    }

    public class Employee
    {
        public int Id { get; set; }
        [Required]
        public string Name { get; set; } = string.Empty;
        [Required]
        public string Email { get; set; } = string.Empty;
        public int DepartmentId { get; set; }
        public Department? Department { get; set; }
        public string? AzureAdId { get; set; }
    }

    public class Device
    {
        public int Id { get; set; }
        [Required]
        public string SerialNumber { get; set; } = string.Empty;
        [Required]
        public string AssetTag { get; set; } = string.Empty;
        [Required]
        public string Model { get; set; } = string.Empty;
        [Required]
        public string Manufacturer { get; set; } = string.Empty;
        public string CPU { get; set; } = string.Empty;
        public string RAM { get; set; } = string.Empty;
        public string Storage { get; set; } = string.Empty;
        public string OSVersion { get; set; } = string.Empty;
        public DateTime PurchaseDate { get; set; } = DateTime.UtcNow;
        public DateTime WarrantyExpiration { get; set; } = DateTime.UtcNow.AddYears(3);
        
        // Lifecycle Status: Procurement, Approval, Purchase, Inventory, Assignment, Configuration, SoftwareInstallation, Maintenance, Repair, Return, Retired
        [Required]
        public string Status { get; set; } = "Procurement";
        public string Location { get; set; } = "HQ";
        public string? Barcode { get; set; }
        public string? QrCode { get; set; }
        public int? AssignedEmployeeId { get; set; }
        public Employee? AssignedEmployee { get; set; }
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    }

    public class DeviceAssignment
    {
        public int Id { get; set; }
        public int DeviceId { get; set; }
        public Device? Device { get; set; }
        public int EmployeeId { get; set; }
        public Employee? Employee { get; set; }
        public DateTime AssignedDate { get; set; } = DateTime.UtcNow;
        public DateTime? ReturnedDate { get; set; }
        public string? Notes { get; set; }
    }

    public class SoftwarePackage
    {
        public int Id { get; set; }
        [Required]
        public string Name { get; set; } = string.Empty; // Visual Studio, Office, Teams, Git, Docker, VS Code, Chrome
        public string Version { get; set; } = string.Empty;
        public string Category { get; set; } = string.Empty; // Developer Tools, Productivity, Collaboration
        public string Publisher { get; set; } = string.Empty;
        public string InstallerUrl { get; set; } = string.Empty;
        public bool IsRequired { get; set; } = false;
    }

    public class SoftwareInstallation
    {
        public int Id { get; set; }
        public int DeviceId { get; set; }
        public Device? Device { get; set; }
        public int SoftwarePackageId { get; set; }
        public SoftwarePackage? SoftwarePackage { get; set; }
        public DateTime InstalledDate { get; set; } = DateTime.UtcNow;
        // Status: Pending, Downloading, Installing, Installed, Failed
        [Required]
        public string Status { get; set; } = "Pending";
        public string? ErrorMessage { get; set; }
    }

    public class SupportTicket
    {
        public int Id { get; set; }
        [Required]
        public string Title { get; set; } = string.Empty;
        [Required]
        public string Description { get; set; } = string.Empty;
        public int CreatedById { get; set; } // Employee ID
        public Employee? CreatedBy { get; set; }
        public int? AssignedToId { get; set; } // User ID (Technician/ITManager)
        public User? AssignedTo { get; set; }
        // Status: Open, Assigned, InProgress, Resolved, Closed
        [Required]
        public string Status { get; set; } = "Open";
        // Priority: Low, Medium, High, Critical
        [Required]
        public string Priority { get; set; } = "Medium";
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
        public string? ResolutionNotes { get; set; }
    }

    public class MaintenanceLog
    {
        public int Id { get; set; }
        public int DeviceId { get; set; }
        public Device? Device { get; set; }
        public int PerformedById { get; set; } // User ID (Technician)
        public User? PerformedBy { get; set; }
        [Required]
        public string Description { get; set; } = string.Empty;
        public decimal Cost { get; set; }
        public DateTime MaintenanceDate { get; set; } = DateTime.UtcNow;
        public string? Notes { get; set; }
    }

    public class Policy
    {
        public int Id { get; set; }
        [Required]
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Value { get; set; } = string.Empty;
        public string TargetType { get; set; } = "Device"; // OS, Security, Device
    }

    public class ComplianceReport
    {
        public int Id { get; set; }
        public int DeviceId { get; set; }
        public Device? Device { get; set; }
        public bool IsEncrypted { get; set; } = true;
        public string BitLockerStatus { get; set; } = "Enabled"; // Enabled, Disabled
        public string AntivirusStatus { get; set; } = "Running";  // Running, Stopped, OutOfDate
        public string FirewallStatus { get; set; } = "Active";    // Active, Inactive
        public DateTime LastWindowsUpdate { get; set; } = DateTime.UtcNow.AddDays(-5);
        public DateTime LastScanDate { get; set; } = DateTime.UtcNow;
        public string OverallStatus { get; set; } = "Compliant"; // Compliant, NonCompliant
    }

    public class AuditLog
    {
        public int Id { get; set; }
        public int? UserId { get; set; }
        public User? User { get; set; }
        [Required]
        public string Action { get; set; } = string.Empty;
        [Required]
        public string EntityName { get; set; } = string.Empty;
        public int? EntityId { get; set; }
        public DateTime Timestamp { get; set; } = DateTime.UtcNow;
        public string Details { get; set; } = string.Empty;
    }
}
