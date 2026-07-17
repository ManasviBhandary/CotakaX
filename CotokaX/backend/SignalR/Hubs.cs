using Microsoft.AspNetCore.SignalR;
using System.Threading.Tasks;

namespace CotokaX.Api.SignalR
{
    public class NotificationHub : Hub
    {
        public async Task BroadcastAlert(string message, string severity)
        {
            await Clients.All.SendAsync("ReceiveAlert", new { message, severity, timestamp = System.DateTime.UtcNow });
        }

        public async Task BroadcastTicketUpdate(int ticketId, string status, string title)
        {
            await Clients.All.SendAsync("ReceiveTicketUpdate", new { ticketId, status, title });
        }
    }

    public class DeploymentHub : Hub
    {
        public async Task JoinDeviceGroup(string serialNumber)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, serialNumber);
        }

        public async Task LeaveDeviceGroup(string serialNumber)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, serialNumber);
        }

        public async Task SendProgress(string serialNumber, string phase, int percent, string message)
        {
            await Clients.Group(serialNumber).SendAsync("ReceiveProgress", new { phase, percent, message });
        }
    }
}
