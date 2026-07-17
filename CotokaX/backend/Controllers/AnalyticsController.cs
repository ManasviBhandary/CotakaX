using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CotokaX.Api.Repositories;

namespace CotokaX.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AnalyticsController : ControllerBase
    {
        private readonly CotokaDbContext _db;

        public AnalyticsController(CotokaDbContext db)
        {
            _db = db;
        }

        [HttpGet]
        public async Task<IActionResult> GetAnalyticsSummary()
        {
            // 1. Assets by Department
            var assetsByDept = await _db.Devices
                .Include(d => d.AssignedEmployee)
                .ThenInclude(e => e!.Department)
                .Where(d => d.AssignedEmployeeId != null)
                .GroupBy(d => d.AssignedEmployee!.Department!.Name)
                .Select(g => new { Department = g.Key, Count = g.Count() })
                .ToListAsync();

            // 2. Warranty Expiration Slices
            var now = DateTime.UtcNow;
            var expired = await _db.Devices.CountAsync(d => d.WarrantyExpiration <= now);
            var expiring90 = await _db.Devices.CountAsync(d => d.WarrantyExpiration > now && d.WarrantyExpiration <= now.AddDays(90));
            var expiring365 = await _db.Devices.CountAsync(d => d.WarrantyExpiration > now.AddDays(90) && d.WarrantyExpiration <= now.AddDays(365));
            var healthy = await _db.Devices.CountAsync(d => d.WarrantyExpiration > now.AddDays(365));

            var warrantySummary = new
            {
                Expired = expired,
                ExpiringIn3Months = expiring90,
                ExpiringInYear = expiring365,
                Healthy = healthy
            };

            // 3. Software Installation Usage Counts
            var softwareUsage = await _db.SoftwareInstallations
                .Include(si => si.SoftwarePackage)
                .GroupBy(si => si.SoftwarePackage!.Name)
                .Select(g => new { Software = g.Key, Installations = g.Count() })
                .ToListAsync();

            // Fill in software packages that might have 0 installations
            var allSoftwareNames = await _db.SoftwarePackages.Select(s => s.Name).ToListAsync();
            var softwareUsageList = allSoftwareNames
                .Select(name => new 
                { 
                    Software = name, 
                    Installations = softwareUsage.FirstOrDefault(u => u.Software == name)?.Installations ?? 0 
                })
                .ToList();

            // 4. Asset Status Utilization
            var assetStatus = await _db.Devices
                .GroupBy(d => d.Status)
                .Select(g => new { Status = g.Key, Count = g.Count() })
                .ToListAsync();

            // 5. Repair and Maintenance Costs (Grouped by Month Name/Index)
            var maintenanceLogs = await _db.MaintenanceLogs.ToListAsync();
            var repairCosts = maintenanceLogs
                .GroupBy(l => l.MaintenanceDate.ToString("MMMM yyyy"))
                .Select(g => new { Month = g.Key, TotalCost = g.Sum(l => l.Cost) })
                .ToList();

            // 6. Support Tickets Triage Counts
            var totalTickets = await _db.SupportTickets.CountAsync();
            var openTickets = await _db.SupportTickets.CountAsync(t => t.Status == "Open" || t.Status == "InProgress");
            var resolvedTickets = await _db.SupportTickets.CountAsync(t => t.Status == "Resolved" || t.Status == "Closed");

            // 7. Recent Activity Logs
            var auditLogs = await _db.AuditLogs
                .OrderByDescending(al => al.Timestamp)
                .Take(10)
                .ToListAsync();

            return Ok(new
            {
                AssetsByDepartment = assetsByDept,
                WarrantyStatus = warrantySummary,
                SoftwareUsage = softwareUsageList,
                AssetStatusDistribution = assetStatus,
                RepairCosts = repairCosts,
                TicketsSummary = new
                {
                    Total = totalTickets,
                    Active = openTickets,
                    Resolved = resolvedTickets
                },
                RecentActivities = auditLogs
            });
        }
    }
}
