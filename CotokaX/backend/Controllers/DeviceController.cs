using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CotokaX.Api.Models;
using CotokaX.Api.Repositories;

namespace CotokaX.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class DeviceController : ControllerBase
    {
        private readonly CotokaDbContext _db;

        public DeviceController(CotokaDbContext db)
        {
            _db = db;
        }

        [HttpGet]
        public async Task<IActionResult> GetDevices([FromQuery] string? search, [FromQuery] string? status, [FromQuery] string? location)
        {
            var query = _db.Devices
                .Include(d => d.AssignedEmployee)
                .AsQueryable();

            if (!string.IsNullOrEmpty(search))
            {
                var s = search.ToLower();
                query = query.Where(d => 
                    d.SerialNumber.ToLower().Contains(s) || 
                    d.AssetTag.ToLower().Contains(s) || 
                    d.Model.ToLower().Contains(s) || 
                    d.Manufacturer.ToLower().Contains(s)
                );
            }

            if (!string.IsNullOrEmpty(status))
            {
                query = query.Where(d => d.Status == status);
            }

            if (!string.IsNullOrEmpty(location))
            {
                query = query.Where(d => d.Location == location);
            }

            var devices = await query.OrderByDescending(d => d.Id).ToListAsync();
            return Ok(devices);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetDevice(int id)
        {
            var device = await _db.Devices
                .Include(d => d.AssignedEmployee)
                .FirstOrDefaultAsync(d => d.Id == id);

            if (device == null) return NotFound(new { message = "Device not found" });

            var compliance = await _db.ComplianceReports.FirstOrDefaultAsync(c => c.DeviceId == id);
            var history = await _db.DeviceAssignments
                .Include(da => da.Employee)
                .Where(da => da.DeviceId == id)
                .OrderByDescending(da => da.AssignedDate)
                .ToListAsync();

            var installations = await _db.SoftwareInstallations
                .Include(si => si.SoftwarePackage)
                .Where(si => si.DeviceId == id)
                .ToListAsync();

            return Ok(new
            {
                Device = device,
                Compliance = compliance,
                AssignmentHistory = history,
                InstalledSoftware = installations
            });
        }

        [HttpPost]
        public async Task<IActionResult> CreateDevice([FromBody] DeviceUpsertDto dto)
        {
            var device = new Device
            {
                SerialNumber = dto.SerialNumber,
                AssetTag = dto.AssetTag,
                Model = dto.Model,
                Manufacturer = dto.Manufacturer,
                CPU = dto.CPU,
                RAM = dto.RAM,
                Storage = dto.Storage,
                OSVersion = dto.OSVersion,
                Status = dto.Status,
                Location = dto.Location,
                AssignedEmployeeId = dto.AssignedEmployeeId,
                Barcode = dto.SerialNumber,
                QrCode = dto.SerialNumber,
                UpdatedAt = DateTime.UtcNow
            };

            _db.Devices.Add(device);
            await _db.SaveChangesAsync();

            // Set up default security compliance report
            var comp = new ComplianceReport
            {
                DeviceId = device.Id,
                IsEncrypted = true,
                BitLockerStatus = "Enabled",
                AntivirusStatus = "Running",
                FirewallStatus = "Active",
                OverallStatus = "Compliant"
            };
            _db.ComplianceReports.Add(comp);

            // Log Audit
            _db.AuditLogs.Add(new AuditLog
            {
                Action = "Device Created",
                EntityName = "Device",
                EntityId = device.Id,
                Details = $"Device {device.AssetTag} ({device.Model}) created manually in inventory."
            });

            await _db.SaveChangesAsync();
            return CreatedAtAction(nameof(GetDevice), new { id = device.Id }, device);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateDevice(int id, [FromBody] DeviceUpsertDto dto)
        {
            var device = await _db.Devices.FindAsync(id);
            if (device == null) return NotFound(new { message = "Device not found" });

            device.SerialNumber = dto.SerialNumber;
            device.AssetTag = dto.AssetTag;
            device.Model = dto.Model;
            device.Manufacturer = dto.Manufacturer;
            device.CPU = dto.CPU;
            device.RAM = dto.RAM;
            device.Storage = dto.Storage;
            device.OSVersion = dto.OSVersion;
            device.Status = dto.Status;
            device.Location = dto.Location;
            device.AssignedEmployeeId = dto.AssignedEmployeeId;
            device.UpdatedAt = DateTime.UtcNow;

            _db.Entry(device).State = EntityState.Modified;

            _db.AuditLogs.Add(new AuditLog
            {
                Action = "Device Updated",
                EntityName = "Device",
                EntityId = device.Id,
                Details = $"Device specs/status updated. Current Status: {device.Status}."
            });

            await _db.SaveChangesAsync();
            return Ok(device);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteDevice(int id)
        {
            var device = await _db.Devices.FindAsync(id);
            if (device == null) return NotFound(new { message = "Device not found" });

            _db.Devices.Remove(device);

            _db.AuditLogs.Add(new AuditLog
            {
                Action = "Device Deleted",
                EntityName = "Device",
                EntityId = id,
                Details = $"Device {device.AssetTag} (Serial: {device.SerialNumber}) removed from system."
            });

            await _db.SaveChangesAsync();
            return Ok(new { message = "Device deleted successfully" });
        }

        [HttpPost("assign")]
        public async Task<IActionResult> AssignDevice([FromBody] DeviceAssignmentDto dto)
        {
            var device = await _db.Devices.FindAsync(dto.DeviceId);
            var employee = await _db.Employees.FindAsync(dto.EmployeeId);

            if (device == null || employee == null)
            {
                return BadRequest(new { message = "Invalid Device ID or Employee ID" });
            }

            // Close existing open assignments for this device
            var openAssignments = await _db.DeviceAssignments
                .Where(da => da.DeviceId == dto.DeviceId && da.ReturnedDate == null)
                .ToListAsync();

            foreach (var assignment in openAssignments)
            {
                assignment.ReturnedDate = DateTime.UtcNow;
            }

            // Add new assignment
            var newAssignment = new DeviceAssignment
            {
                DeviceId = dto.DeviceId,
                EmployeeId = dto.EmployeeId,
                AssignedDate = DateTime.UtcNow,
                Notes = dto.Notes
            };

            device.AssignedEmployeeId = dto.EmployeeId;
            device.Status = "Ready to Use"; // Update status to ready

            _db.DeviceAssignments.Add(newAssignment);
            _db.Entry(device).State = EntityState.Modified;

            _db.AuditLogs.Add(new AuditLog
            {
                Action = "Device Assigned",
                EntityName = "Device",
                EntityId = device.Id,
                Details = $"Device {device.AssetTag} assigned to employee {employee.Name}."
            });

            await _db.SaveChangesAsync();
            return Ok(new { message = "Device assigned successfully", assignment = newAssignment });
        }

        [HttpPost("return/{id}")]
        public async Task<IActionResult> ReturnDevice(int id, [FromQuery] string? notes)
        {
            var device = await _db.Devices.Include(d => d.AssignedEmployee).FirstOrDefaultAsync(d => d.Id == id);
            if (device == null) return NotFound(new { message = "Device not found" });

            string empName = device.AssignedEmployee?.Name ?? "Unknown";

            // Close open assignments
            var openAssignments = await _db.DeviceAssignments
                .Where(da => da.DeviceId == id && da.ReturnedDate == null)
                .ToListAsync();

            foreach (var assignment in openAssignments)
            {
                assignment.ReturnedDate = DateTime.UtcNow;
                if (!string.IsNullOrEmpty(notes))
                {
                    assignment.Notes += $" | Return comments: {notes}";
                }
            }

            device.AssignedEmployeeId = null;
            device.Status = "Inventory"; // Back to inventory

            _db.Entry(device).State = EntityState.Modified;

            _db.AuditLogs.Add(new AuditLog
            {
                Action = "Device Returned",
                EntityName = "Device",
                EntityId = device.Id,
                Details = $"Device {device.AssetTag} returned by employee {empName}."
            });

            await _db.SaveChangesAsync();
            return Ok(new { message = "Device returned to inventory successfully" });
        }

        [HttpGet("export/csv")]
        public async Task<IActionResult> ExportCsv()
        {
            var devices = await _db.Devices.Include(d => d.AssignedEmployee).ToListAsync();
            var csv = new StringBuilder();
            csv.AppendLine("ID,Asset Tag,Serial Number,Manufacturer,Model,CPU,RAM,Storage,OS Version,Status,Location,Assigned Employee");

            foreach (var d in devices)
            {
                csv.AppendLine($"{d.Id},{d.AssetTag},{d.SerialNumber},{d.Manufacturer},{d.Model},{d.CPU},{d.RAM},{d.Storage},{d.OSVersion},{d.Status},{d.Location},{d.AssignedEmployee?.Name ?? "Unassigned"}");
            }

            var bytes = Encoding.UTF8.GetBytes(csv.ToString());
            return File(bytes, "text/csv", "CotokaX_Devices_Export.csv");
        }

        [HttpPost("bulk-upload")]
        public async Task<IActionResult> BulkUpload([FromBody] List<DeviceUpsertDto> items)
        {
            if (items == null || !items.Any()) return BadRequest(new { message = "No devices to import" });

            var addedCount = 0;
            foreach (var dto in items)
            {
                var device = new Device
                {
                    SerialNumber = dto.SerialNumber,
                    AssetTag = dto.AssetTag,
                    Model = dto.Model,
                    Manufacturer = dto.Manufacturer,
                    CPU = dto.CPU,
                    RAM = dto.RAM,
                    Storage = dto.Storage,
                    OSVersion = dto.OSVersion,
                    Status = dto.Status,
                    Location = dto.Location,
                    Barcode = dto.SerialNumber,
                    QrCode = dto.SerialNumber,
                    UpdatedAt = DateTime.UtcNow
                };

                _db.Devices.Add(device);
                await _db.SaveChangesAsync(); // Fetch Id

                var comp = new ComplianceReport
                {
                    DeviceId = device.Id,
                    IsEncrypted = true,
                    BitLockerStatus = "Enabled",
                    AntivirusStatus = "Running",
                    FirewallStatus = "Active",
                    OverallStatus = "Compliant"
                };
                _db.ComplianceReports.Add(comp);
                addedCount++;
            }

            _db.AuditLogs.Add(new AuditLog
            {
                Action = "Bulk Import Completed",
                EntityName = "Device",
                Details = $"Imported {addedCount} devices via JSON upload."
            });

            await _db.SaveChangesAsync();

            return Ok(new { message = $"Successfully imported {addedCount} devices." });
        }
    }
}
