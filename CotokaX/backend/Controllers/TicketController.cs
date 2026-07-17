using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.SignalR;
using CotokaX.Api.Models;
using CotokaX.Api.Repositories;
using CotokaX.Api.SignalR;

namespace CotokaX.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class TicketController : ControllerBase
    {
        private readonly CotokaDbContext _db;
        private readonly IHubContext<NotificationHub> _notificationHub;

        public TicketController(CotokaDbContext db, IHubContext<NotificationHub> notificationHub)
        {
            _db = db;
            _notificationHub = notificationHub;
        }

        [HttpGet]
        public async Task<IActionResult> GetTickets()
        {
            var list = await _db.SupportTickets
                .Include(t => t.CreatedBy)
                .Include(t => t.AssignedTo)
                .OrderByDescending(t => t.Id)
                .ToListAsync();

            return Ok(list);
        }

        [HttpGet("employee/{id}")]
        public async Task<IActionResult> GetEmployeeTickets(int id)
        {
            var list = await _db.SupportTickets
                .Include(t => t.AssignedTo)
                .Where(t => t.CreatedById == id)
                .OrderByDescending(t => t.Id)
                .ToListAsync();

            return Ok(list);
        }

        [HttpPost]
        public async Task<IActionResult> CreateTicket([FromBody] TicketCreateDto dto)
        {
            var employee = await _db.Employees.FindAsync(dto.CreatedById);
            if (employee == null) return BadRequest(new { message = "Invalid Employee ID" });

            var ticket = new SupportTicket
            {
                Title = dto.Title,
                Description = dto.Description,
                CreatedById = dto.CreatedById,
                Status = "Open",
                Priority = dto.Priority,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            _db.SupportTickets.Add(ticket);
            await _db.SaveChangesAsync();

            // Broad cast alert
            await _notificationHub.Clients.All.SendAsync("ReceiveAlert", new 
            { 
                message = $"New Ticket #{ticket.Id} raised: '{ticket.Title}' (Priority: {ticket.Priority})",
                severity = ticket.Priority == "Critical" ? "error" : "warning",
                timestamp = DateTime.UtcNow
            });

            return CreatedAtAction(nameof(GetTickets), new { id = ticket.Id }, ticket);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateTicket(int id, [FromBody] TicketUpdateDto dto)
        {
            var ticket = await _db.SupportTickets
                .Include(t => t.CreatedBy)
                .FirstOrDefaultAsync(t => t.Id == id);

            if (ticket == null) return NotFound(new { message = "Ticket not found" });

            ticket.Status = dto.Status;
            ticket.UpdatedAt = DateTime.UtcNow;

            if (dto.AssignedToId.HasValue)
            {
                ticket.AssignedToId = dto.AssignedToId.Value;
            }

            if (!string.IsNullOrEmpty(dto.ResolutionNotes))
            {
                ticket.ResolutionNotes = dto.ResolutionNotes;
            }

            _db.Entry(ticket).State = EntityState.Modified;

            // Log Audit
            _db.AuditLogs.Add(new AuditLog
            {
                Action = "Ticket Updated",
                EntityName = "SupportTicket",
                EntityId = ticket.Id,
                Details = $"Ticket #{ticket.Id} status changed to {ticket.Status}."
            });

            // If resolved, create a maintenance record if the ticket is device-related
            if (ticket.Status == "Resolved")
            {
                // Find device assigned to this employee to log maintenance
                var device = await _db.Devices.FirstOrDefaultAsync(d => d.AssignedEmployeeId == ticket.CreatedById);
                if (device != null)
                {
                    // Update device state back to active
                    device.Status = "Ready to Use";
                    _db.Entry(device).State = EntityState.Modified;

                    // Insert Maintenance Log
                    var maintLog = new MaintenanceLog
                    {
                        DeviceId = device.Id,
                        PerformedById = ticket.AssignedToId ?? 3, // Default to Technician seeded ID
                        Description = $"Resolved Helpdesk Ticket #{ticket.Id}: {ticket.Title}",
                        Cost = 150.00m, // Simulated cost
                        MaintenanceDate = DateTime.UtcNow,
                        Notes = ticket.ResolutionNotes
                    };
                    _db.MaintenanceLogs.Add(maintLog);
                }
            }

            await _db.SaveChangesAsync();

            // Broad cast ticket state update
            await _notificationHub.Clients.All.SendAsync("ReceiveTicketUpdate", new 
            { 
                ticketId = ticket.Id, 
                status = ticket.Status, 
                title = ticket.Title 
            });

            return Ok(ticket);
        }
    }
}
