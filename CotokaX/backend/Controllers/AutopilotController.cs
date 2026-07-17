using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CotokaX.Api.Models;
using CotokaX.Api.Repositories;
using CotokaX.Api.Services;

namespace CotokaX.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AutopilotController : ControllerBase
    {
        private readonly CotokaDbContext _db;
        private readonly AutopilotSimulator _simulator;

        public AutopilotController(CotokaDbContext db, AutopilotSimulator simulator)
        {
            _db = db;
            _simulator = simulator;
        }

        [HttpGet("profiles")]
        public IActionResult GetProfiles()
        {
            var profiles = new List<object>
            {
                new { Name = "Standard Employee Profile", ProvisioningMode = "User-driven", AadJoin = true, CoreApps = new string[] { "Microsoft 365", "Teams", "Chrome", "Git" } },
                new { Name = "Developer Profile", ProvisioningMode = "User-driven", AadJoin = true, CoreApps = new string[] { "Microsoft 365", "Teams", "Chrome", "Git", "VS Code", "Visual Studio 2022", "Docker Desktop" } },
                new { Name = "High Security Kiosk", ProvisioningMode = "Self-deploying", AadJoin = true, CoreApps = new string[] { "Chrome" } }
            };
            return Ok(profiles);
        }

        [HttpPost("register")]
        public async Task<IActionResult> RegisterDevice([FromBody] AutopilotRegisterDto dto)
        {
            if (await _db.Devices.AnyAsync(d => d.SerialNumber == dto.SerialNumber))
            {
                return BadRequest(new { message = "Device Serial Number already registered in ecosystem" });
            }

            var device = new Device
            {
                SerialNumber = dto.SerialNumber,
                AssetTag = "CTX-AP-" + Guid.NewGuid().ToString("N").Substring(0, 5).ToUpper(),
                Model = dto.Model,
                Manufacturer = dto.Manufacturer,
                CPU = "Intel Core i5-1340P",
                RAM = "16 GB DDR5",
                Storage = "512 GB SSD",
                OSVersion = "Windows 11 Setup (OOBE)",
                Status = "Procurement", // Start state
                Location = "IT Storage Rm 1",
                UpdatedAt = DateTime.UtcNow
            };

            _db.Devices.Add(device);
            await _db.SaveChangesAsync();

            // Set default compliance report
            _db.ComplianceReports.Add(new ComplianceReport
            {
                DeviceId = device.Id,
                IsEncrypted = false,
                BitLockerStatus = "Disabled",
                AntivirusStatus = "Stopped",
                FirewallStatus = "Inactive",
                OverallStatus = "Non-compliant"
            });

            _db.AuditLogs.Add(new AuditLog
            {
                Action = "Autopilot Register",
                EntityName = "Device",
                EntityId = device.Id,
                Details = $"Device {device.SerialNumber} registered with Windows Autopilot profile: {dto.ProfileName}"
            });

            await _db.SaveChangesAsync();

            return Ok(new { message = "Device registered to Windows Autopilot registry successfully", device });
        }

        [HttpPost("provision")]
        public async Task<IActionResult> ProvisionDevice([FromBody] AutopilotSimulateRequest request)
        {
            var device = await _db.Devices.FindAsync(request.DeviceId);
            if (device == null) return NotFound(new { message = "Device not found" });

            // Assign to employee (we will use a default or first available employee for simulation)
            var emp = await _db.Employees.FirstOrDefaultAsync();
            if (emp == null) return BadRequest(new { message = "No employee found in database to assign the device to" });

            // Trigger simulator
            _simulator.StartSimulation(device.Id, request.ProfileName, emp.Id);

            return Accepted(new { message = "Autopilot provisioning simulation launched in the background.", deviceId = device.Id });
        }
    }
}
