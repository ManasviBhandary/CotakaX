using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using CotokaX.Api.Models;
using CotokaX.Api.Repositories;
using CotokaX.Api.SignalR;

namespace CotokaX.Api.Services
{
    public class AutopilotSimulator
    {
        private readonly IServiceProvider _serviceProvider;
        private readonly IHubContext<DeploymentHub> _deploymentHub;
        private readonly IHubContext<NotificationHub> _notificationHub;

        public AutopilotSimulator(IServiceProvider serviceProvider, 
                                  IHubContext<DeploymentHub> deploymentHub,
                                  IHubContext<NotificationHub> notificationHub)
        {
            _serviceProvider = serviceProvider;
            _deploymentHub = deploymentHub;
            _notificationHub = notificationHub;
        }

        public void StartSimulation(int deviceId, string profileName, int employeeId)
        {
            // Run in background thread
            Task.Run(async () =>
            {
                using var scope = _serviceProvider.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<CotokaDbContext>();

                var device = await db.Devices.FindAsync(deviceId);
                if (device == null) return;

                var employee = await db.Employees.FindAsync(employeeId);
                string empName = employee?.Name ?? "Employee";

                try
                {
                    // Step 1: Secure Connection & Handshake
                    device.Status = "Configuration";
                    await db.SaveChangesAsync();
                    await SendUpdate(device.SerialNumber, "Hardware Hash Validation", 15, "Authenticating hardware hash with cloud registry...");
                    await Task.Delay(2000);

                    // Step 2: Join Azure Active Directory
                    await SendUpdate(device.SerialNumber, "AAD Join", 35, $"Registering device to Azure AD. Creating tenant workspace for {empName}...");
                    await Task.Delay(2000);

                    // Step 3: Configure Security Policies
                    await SendUpdate(device.SerialNumber, "Policy Sync", 55, $"Syncing compliance policies (BitLocker, Antivirus, Firewall) for profile '{profileName}'...");
                    await Task.Delay(2000);

                    // Step 4: Install Essential Software
                    device.Status = "SoftwareInstallation";
                    await db.SaveChangesAsync();
                    await SendUpdate(device.SerialNumber, "Software Deployment", 75, "Installing core applications: Chrome, Microsoft Teams, Git, Microsoft 365...");
                    
                    // Seed initial installations
                    var coreApps = db.SoftwarePackages.Where(s => s.IsRequired).ToList();
                    foreach (var app in coreApps)
                    {
                        var install = new SoftwareInstallation
                        {
                            DeviceId = device.Id,
                            SoftwarePackageId = app.Id,
                            Status = "Installed",
                            InstalledDate = DateTime.UtcNow
                        };
                        db.SoftwareInstallations.Add(install);
                    }
                    await db.SaveChangesAsync();
                    await Task.Delay(2000);

                    // Step 5: Wrap up
                    device.Status = "Ready to Use";
                    device.AssignedEmployeeId = employeeId;
                    
                    // Add Assignment record
                    var assignment = new DeviceAssignment
                    {
                        DeviceId = device.Id,
                        EmployeeId = employeeId,
                        AssignedDate = DateTime.UtcNow,
                        Notes = $"Auto-provisioned via Windows Autopilot profile: {profileName}."
                    };
                    db.DeviceAssignments.Add(assignment);

                    // Log audit
                    var audit = new AuditLog
                    {
                        Action = "Autopilot Provisioning Completed",
                        EntityName = "Device",
                        EntityId = device.Id,
                        Details = $"Device {device.SerialNumber} assigned to {empName} and successfully provisioned."
                    };
                    db.AuditLogs.Add(audit);

                    await db.SaveChangesAsync();

                    await SendUpdate(device.SerialNumber, "Finalizing", 100, "Device setup completed. Rebooting to user desktop...");
                    
                    // Broadcast a general notification
                    await _notificationHub.Clients.All.SendAsync("ReceiveAlert", new 
                    { 
                        message = $"Device {device.AssetTag} is fully provisioned and ready for {empName}!", 
                        severity = "success", 
                        timestamp = DateTime.UtcNow 
                    });
                }
                catch (Exception ex)
                {
                    await SendUpdate(device.SerialNumber, "Failed", 0, $"Autopilot enrollment failed: {ex.Message}");
                }
            });
        }

        private async Task SendUpdate(string serialNumber, string phase, int percent, string message)
        {
            await _deploymentHub.Clients.Group(serialNumber).SendAsync("ReceiveProgress", new { phase, percent, message });
        }
    }

    public class SoftwareDeployer
    {
        private readonly IServiceProvider _serviceProvider;
        private readonly IHubContext<DeploymentHub> _deploymentHub;
        private readonly IHubContext<NotificationHub> _notificationHub;

        public SoftwareDeployer(IServiceProvider serviceProvider, 
                                IHubContext<DeploymentHub> deploymentHub,
                                IHubContext<NotificationHub> notificationHub)
        {
            _serviceProvider = serviceProvider;
            _deploymentHub = deploymentHub;
            _notificationHub = notificationHub;
        }

        public void StartDeployment(int deviceId, int packageId)
        {
            Task.Run(async () =>
            {
                using var scope = _serviceProvider.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<CotokaDbContext>();

                var device = await db.Devices.FindAsync(deviceId);
                var package = await db.SoftwarePackages.FindAsync(packageId);

                if (device == null || package == null) return;

                // Create installation tracking
                var installation = new SoftwareInstallation
                {
                    DeviceId = deviceId,
                    SoftwarePackageId = packageId,
                    Status = "Downloading",
                    InstalledDate = DateTime.UtcNow
                };
                db.SoftwareInstallations.Add(installation);
                await db.SaveChangesAsync();

                try
                {
                    await SendUpdate(device.SerialNumber, package.Name, "Downloading", 25, $"Downloading package {package.Name} (v{package.Version})...");
                    await Task.Delay(2000);

                    installation.Status = "Installing";
                    db.Entry(installation).State = EntityState.Modified;
                    await db.SaveChangesAsync();
                    await SendUpdate(device.SerialNumber, package.Name, "Installing", 60, $"Executing remote installer command silent-deploy for {package.Name}...");
                    await Task.Delay(2500);

                    installation.Status = "Installed";
                    installation.InstalledDate = DateTime.UtcNow;
                    db.Entry(installation).State = EntityState.Modified;

                    // Log audit log
                    db.AuditLogs.Add(new AuditLog
                    {
                        Action = "Software Installed",
                        EntityName = "SoftwareInstallation",
                        EntityId = installation.Id,
                        Details = $"Package '{package.Name}' deployed successfully to device {device.SerialNumber}."
                    });
                    
                    await db.SaveChangesAsync();

                    await SendUpdate(device.SerialNumber, package.Name, "Installed", 100, $"Installation verified. {package.Name} is running.");

                    // Broadcast notification
                    await _notificationHub.Clients.All.SendAsync("ReceiveAlert", new 
                    { 
                        message = $"Software '{package.Name}' installed on {device.AssetTag} successfully.", 
                        severity = "info", 
                        timestamp = DateTime.UtcNow 
                    });
                }
                catch (Exception ex)
                {
                    installation.Status = "Failed";
                    installation.ErrorMessage = ex.Message;
                    db.Entry(installation).State = EntityState.Modified;
                    await db.SaveChangesAsync();

                    await SendUpdate(device.SerialNumber, package.Name, "Failed", 0, $"Installation failed: {ex.Message}");
                    
                    await _notificationHub.Clients.All.SendAsync("ReceiveAlert", new 
                    { 
                        message = $"Failed to install '{package.Name}' on {device.AssetTag}.", 
                        severity = "error", 
                        timestamp = DateTime.UtcNow 
                    });
                }
            });
        }

        private async Task SendUpdate(string serialNumber, string softwareName, string status, int percent, string message)
        {
            await _deploymentHub.Clients.Group(serialNumber).SendAsync("ReceiveSoftwareProgress", new 
            { 
                softwareName, 
                status, 
                percent, 
                message 
            });
        }
    }
}
