using System;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using CotokaX.Api.Repositories;
using CotokaX.Api.Models;

namespace CotokaX.Api.Services
{
    public class AiAssistantService
    {
        private readonly CotokaDbContext _db;

        public AiAssistantService(CotokaDbContext db)
        {
            _db = db;
        }

        public async Task<AiResponse> ProcessQuestionAsync(string question)
        {
            var q = question.ToLowerInvariant();
            
            // Check for Outdated Windows Question
            if (q.Contains("windows version") || q.Contains("outdated windows") || q.Contains("legacy windows"))
            {
                var outdatedDevices = await _db.Devices
                    .Where(d => d.OSVersion.Contains("Windows 10") || d.OSVersion.Contains("21H") || d.OSVersion.Contains("22H1"))
                    .Select(d => new 
                    {
                        ComputerName = d.AssetTag,
                        d.Model,
                        d.SerialNumber,
                        d.OSVersion,
                        RiskLevel = "High (Approaching EOL)",
                        RecommendedAction = "Schedule Windows 11 upgrade via Autopilot profile sync."
                    })
                    .ToListAsync();

                var markdown = "### Legacy Windows Versions Detected\n\nHere is the analysis of devices with legacy Windows operating systems:\n\n" +
                               "| Computer Name | Model | Current OS Version | Risk Level | Recommended Action |\n" +
                               "|---|---|---|---|---|\n";

                if (!outdatedDevices.Any())
                {
                    markdown += "| - | No devices found with legacy OS | - | - | - |\n";
                }
                else
                {
                    foreach (var d in outdatedDevices)
                    {
                        markdown += $"| **{d.ComputerName}** | {d.Model} | {d.OSVersion} | `{d.RiskLevel}` | {d.RecommendedAction} |\n";
                    }
                }

                return new AiResponse
                {
                    Answer = markdown,
                    Data = outdatedDevices
                };
            }

            // Check for Laptops requiring replacement (Warranty expired/expiring)
            if (q.Contains("replacement") || q.Contains("replace") || q.Contains("warranty exp"))
            {
                var expiryDate = DateTime.UtcNow.AddMonths(6);
                var replaceDevices = await _db.Devices
                    .Where(d => d.WarrantyExpiration <= expiryDate || d.Status == "Retired" || d.Status == "Repair")
                    .Select(d => new
                    {
                        AssetTag = d.AssetTag,
                        d.Model,
                        d.SerialNumber,
                        d.Status,
                        WarrantyExpiration = d.WarrantyExpiration.ToString("yyyy-MM-dd"),
                        StatusReason = d.Status == "Retired" ? "Retired Asset" :
                                       d.Status == "Repair" ? "Repeated Maintenance Needed" :
                                       d.WarrantyExpiration <= DateTime.UtcNow ? "Warranty Expired" : "Warranty Expiring Soon"
                    })
                    .ToListAsync();

                var markdown = "### Recommended Hardware Replacements (Current Quarter)\n\n" +
                               "Based on hardware warranty status, repairs, and lifecycles, the following assets should be decommissioned and replaced:\n\n" +
                               "| Asset Tag | Model | Serial Number | Status | Warranty Expiry | Primary Driver |\n" +
                               "|---|---|---|---|---|---|\n";

                if (!replaceDevices.Any())
                {
                    markdown += "| - | No assets require immediate replacement | - | - | - | - |\n";
                }
                else
                {
                    foreach (var d in replaceDevices)
                    {
                        markdown += $"| **{d.AssetTag}** | {d.Model} | `{d.SerialNumber}` | *{d.Status}* | {d.WarrantyExpiration} | <span style=\"color:coral\">**{d.StatusReason}**</span> |\n";
                    }
                }

                return new AiResponse
                {
                    Answer = markdown,
                    Data = replaceDevices
                };
            }

            // Compliance status check
            if (q.Contains("compliance") || q.Contains("non-compliant") || q.Contains("security status"))
            {
                var nonCompliantList = await _db.ComplianceReports
                    .Include(cr => cr.Device)
                    .Where(cr => cr.OverallStatus != "Compliant")
                    .ToListAsync();

                var markdown = "### Security Compliance Vulnerability Audit\n\n" +
                               "The system detected non-compliant endpoint security configurations:\n\n" +
                               "| Device Tag | Model | Encryption | Antivirus | Firewall | Overall Health |\n" +
                               "|---|---|---|---|---|---|\n";

                if (!nonCompliantList.Any())
                {
                    markdown += "| - | All devices are 100% compliant | - | - | - | - |\n";
                }
                else
                {
                    foreach (var cr in nonCompliantList)
                    {
                        markdown += $"| **{cr.Device?.AssetTag}** | {cr.Device?.Model} | `{cr.BitLockerStatus}` | `{cr.AntivirusStatus}` | `{cr.FirewallStatus}` | <span style=\"color:red\">**Non-Compliant**</span> |\n";
                    }
                }

                return new AiResponse
                {
                    Answer = markdown,
                    Data = nonCompliantList.Select(c => new { Device = c.Device?.AssetTag, c.BitLockerStatus, c.AntivirusStatus, c.FirewallStatus })
                };
            }

            // Ticket analytics or trends
            if (q.Contains("ticket") || q.Contains("issue") || q.Contains("helpdesk"))
            {
                var totalTickets = await _db.SupportTickets.CountAsync();
                var openTickets = await _db.SupportTickets.CountAsync(t => t.Status == "Open" || t.Status == "InProgress");
                var resolvedTickets = await _db.SupportTickets.CountAsync(t => t.Status == "Resolved" || t.Status == "Closed");

                var markdown = "### IT Support Tickets Summary\n\n" +
                               $"* **Total Incidents Logged:** {totalTickets}\n" +
                               $"* **Active (Open/In Progress):** {openTickets}\n" +
                               $"* **Closed/Resolved:** {resolvedTickets}\n\n" +
                               "**Live Triage Recommendations:**\n" +
                               "1. Prioritize critical and high-priority device issues in the queue.\n" +
                               "2. Assign unresolved software requests to the IT technicians.";

                return new AiResponse
                {
                    Answer = markdown,
                    Data = new { totalTickets, openTickets, resolvedTickets }
                };
            }

            // General Inventory details
            var devCount = await _db.Devices.CountAsync();
            var assignedCount = await _db.Devices.CountAsync(d => d.AssignedEmployeeId != null);
            var inStoreCount = await _db.Devices.CountAsync(d => d.Status == "Inventory");
            var inRepairCount = await _db.Devices.CountAsync(d => d.Status == "Repair");

            var summaryText = $"### CotokaX Workspace Intelligence Summary\n\n" +
                              $"I parsed your query: *\"{question}\"*\n\n" +
                              $"Here is a real-time summary of the workspace device ecosystem:\n\n" +
                              $"* **Total Devices Tracked:** {devCount}\n" +
                              $"* **Active Assignments:** {assignedCount} Laptops\n" +
                              $"* **Idle in Storage:** {inStoreCount} Laptops\n" +
                              $"* **Undergoing Maintenance:** {inRepairCount} Laptops\n\n" +
                              $"*You can ask me specific questions like:*\n" +
                              $"1. *\"Which devices have outdated Windows versions?\"*\n" +
                              $"2. *\"Which laptops require replacement this quarter?\"*\n" +
                              $"3. *\"List security non-compliant devices.\"*";

            return new AiResponse
            {
                Answer = summaryText,
                Data = new { devCount, assignedCount, inStoreCount, inRepairCount }
            };
        }
    }
}
