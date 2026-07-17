using Microsoft.EntityFrameworkCore;
using CotokaX.Api.Models;
using System.Security.Cryptography;
using System.Text;

namespace CotokaX.Api.Repositories
{
    public class CotokaDbContext : DbContext
    {
        public CotokaDbContext(DbContextOptions<CotokaDbContext> options) : base(options) { }

        public DbSet<User> Users => Set<User>();
        public DbSet<Role> Roles => Set<Role>();
        public DbSet<Department> Departments => Set<Department>();
        public DbSet<Employee> Employees => Set<Employee>();
        public DbSet<Device> Devices => Set<Device>();
        public DbSet<DeviceAssignment> DeviceAssignments => Set<DeviceAssignment>();
        public DbSet<SoftwarePackage> SoftwarePackages => Set<SoftwarePackage>();
        public DbSet<SoftwareInstallation> SoftwareInstallations => Set<SoftwareInstallation>();
        public DbSet<SupportTicket> SupportTickets => Set<SupportTicket>();
        public DbSet<MaintenanceLog> MaintenanceLogs => Set<MaintenanceLog>();
        public DbSet<Policy> Policies => Set<Policy>();
        public DbSet<ComplianceReport> ComplianceReports => Set<ComplianceReport>();
        public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Configure relationships
            modelBuilder.Entity<User>()
                .HasOne(u => u.Role)
                .WithMany()
                .HasForeignKey(u => u.RoleId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Employee>()
                .HasOne(e => e.Department)
                .WithMany()
                .HasForeignKey(e => e.DepartmentId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Device>()
                .HasOne(d => d.AssignedEmployee)
                .WithMany()
                .HasForeignKey(d => d.AssignedEmployeeId)
                .OnDelete(DeleteBehavior.SetNull);

            modelBuilder.Entity<DeviceAssignment>()
                .HasOne(da => da.Device)
                .WithMany()
                .HasForeignKey(da => da.DeviceId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<DeviceAssignment>()
                .HasOne(da => da.Employee)
                .WithMany()
                .HasForeignKey(da => da.EmployeeId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<SoftwareInstallation>()
                .HasOne(si => si.Device)
                .WithMany()
                .HasForeignKey(si => si.DeviceId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<SoftwareInstallation>()
                .HasOne(si => si.SoftwarePackage)
                .WithMany()
                .HasForeignKey(si => si.SoftwarePackageId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<SupportTicket>()
                .HasOne(t => t.CreatedBy)
                .WithMany()
                .HasForeignKey(t => t.CreatedById)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<SupportTicket>()
                .HasOne(t => t.AssignedTo)
                .WithMany()
                .HasForeignKey(t => t.AssignedToId)
                .OnDelete(DeleteBehavior.SetNull);

            modelBuilder.Entity<MaintenanceLog>()
                .HasOne(ml => ml.Device)
                .WithMany()
                .HasForeignKey(ml => ml.DeviceId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<MaintenanceLog>()
                .HasOne(ml => ml.PerformedBy)
                .WithMany()
                .HasForeignKey(ml => ml.PerformedById)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<ComplianceReport>()
                .HasOne(cr => cr.Device)
                .WithMany()
                .HasForeignKey(cr => cr.DeviceId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<AuditLog>()
                .HasOne(al => al.User)
                .WithMany()
                .HasForeignKey(al => al.UserId)
                .OnDelete(DeleteBehavior.SetNull);

            // Data Seeding
            // Roles
            var roles = new List<Role>
            {
                new Role { Id = 1, Name = "Admin" },
                new Role { Id = 2, Name = "IT Manager" },
                new Role { Id = 3, Name = "Technician" },
                new Role { Id = 4, Name = "Employee" }
            };
            modelBuilder.Entity<Role>().HasData(roles);

            // Departments
            var depts = new List<Department>
            {
                new Department { Id = 1, Name = "Information Technology" },
                new Department { Id = 2, Name = "Human Resources" },
                new Department { Id = 3, Name = "Engineering" },
                new Department { Id = 4, Name = "Sales" },
                new Department { Id = 5, Name = "Finance" }
            };
            modelBuilder.Entity<Department>().HasData(depts);

            // Hash Helper for Seeding
            string HashPassword(string pwd)
            {
                using var sha = SHA256.Create();
                var bytes = sha.ComputeHash(Encoding.UTF8.GetBytes(pwd));
                return Convert.ToBase64String(bytes);
            }

            // Users
            var adminUser = new User
            {
                Id = 1,
                Username = "admin",
                Email = "admin@cotokax.com",
                PasswordHash = HashPassword("Admin123!"),
                RoleId = 1,
                IsMfaEnabled = false,
                CreatedAt = DateTime.UtcNow
            };
            var managerUser = new User
            {
                Id = 2,
                Username = "manager",
                Email = "manager@cotokax.com",
                PasswordHash = HashPassword("Manager123!"),
                RoleId = 2,
                IsMfaEnabled = false,
                CreatedAt = DateTime.UtcNow
            };
            var techUser = new User
            {
                Id = 3,
                Username = "tech",
                Email = "tech@cotokax.com",
                PasswordHash = HashPassword("Tech123!"),
                RoleId = 3,
                IsMfaEnabled = false,
                CreatedAt = DateTime.UtcNow
            };
            var employeeUser = new User
            {
                Id = 4,
                Username = "employee",
                Email = "employee@cotokax.com",
                PasswordHash = HashPassword("Employee123!"),
                RoleId = 4,
                IsMfaEnabled = false,
                CreatedAt = DateTime.UtcNow
            };

            modelBuilder.Entity<User>().HasData(adminUser, managerUser, techUser, employeeUser);

            // Employees
            var employees = new List<Employee>
            {
                new Employee { Id = 1, Name = "John Doe (IT)", Email = "john.doe@cotokax.com", DepartmentId = 1 },
                new Employee { Id = 2, Name = "Alice Smith", Email = "alice.smith@cotokax.com", DepartmentId = 3 },
                new Employee { Id = 3, Name = "Bob Johnson", Email = "bob.johnson@cotokax.com", DepartmentId = 2 },
                new Employee { Id = 4, Name = "Charlie Brown", Email = "charlie.brown@cotokax.com", DepartmentId = 4 }
            };
            modelBuilder.Entity<Employee>().HasData(employees);

            // Software
            var software = new List<SoftwarePackage>
            {
                new SoftwarePackage { Id = 1, Name = "Visual Studio 2022", Version = "17.10", Category = "Developer Tools", Publisher = "Microsoft", InstallerUrl = "/download/vs", IsRequired = false },
                new SoftwarePackage { Id = 2, Name = "Microsoft 365", Version = "16.0", Category = "Productivity", Publisher = "Microsoft", InstallerUrl = "/download/office", IsRequired = true },
                new SoftwarePackage { Id = 3, Name = "Microsoft Teams", Version = "24.1", Category = "Collaboration", Publisher = "Microsoft", InstallerUrl = "/download/teams", IsRequired = true },
                new SoftwarePackage { Id = 4, Name = "Git for Windows", Version = "2.44", Category = "Developer Tools", Publisher = "Git", InstallerUrl = "/download/git", IsRequired = true },
                new SoftwarePackage { Id = 5, Name = "Docker Desktop", Version = "4.28", Category = "Developer Tools", Publisher = "Docker Inc.", InstallerUrl = "/download/docker", IsRequired = false },
                new SoftwarePackage { Id = 6, Name = "Visual Studio Code", Version = "1.87", Category = "Developer Tools", Publisher = "Microsoft", InstallerUrl = "/download/vscode", IsRequired = true },
                new SoftwarePackage { Id = 7, Name = "Google Chrome", Version = "122.0", Category = "Productivity", Publisher = "Google", InstallerUrl = "/download/chrome", IsRequired = true }
            };
            modelBuilder.Entity<SoftwarePackage>().HasData(software);

            // Devices
            var devices = new List<Device>
            {
                new Device 
                { 
                    Id = 1, 
                    SerialNumber = "DEL-CNB12345", 
                    AssetTag = "CTX-DEV-001", 
                    Model = "Latitude 7440", 
                    Manufacturer = "Dell", 
                    CPU = "Intel Core i7-1370P", 
                    RAM = "16 GB DDR5", 
                    Storage = "512 GB NVMe SSD", 
                    OSVersion = "Windows 11 Enterprise (23H2)", 
                    Status = "Ready to Use", 
                    Location = "HQ - Austin", 
                    AssignedEmployeeId = 1,
                    Barcode = "DEL-CNB12345",
                    QrCode = "DEL-CNB12345"
                },
                new Device 
                { 
                    Id = 2, 
                    SerialNumber = "LEN-CNB76543", 
                    AssetTag = "CTX-DEV-002", 
                    Model = "ThinkPad T14 Gen 4", 
                    Manufacturer = "Lenovo", 
                    CPU = "AMD Ryzen 7 PRO 7840U", 
                    RAM = "32 GB LPDDR5x", 
                    Storage = "1 TB NVMe SSD", 
                    OSVersion = "Windows 11 Pro (22H2)", 
                    Status = "Ready to Use", 
                    Location = "HQ - Austin", 
                    AssignedEmployeeId = 2,
                    Barcode = "LEN-CNB76543",
                    QrCode = "LEN-CNB76543"
                },
                new Device 
                { 
                    Id = 3, 
                    SerialNumber = "APL-CNB99887", 
                    AssetTag = "CTX-DEV-003", 
                    Model = "MacBook Pro 14", 
                    Manufacturer = "Apple", 
                    CPU = "Apple M3 Pro", 
                    RAM = "18 GB Unified Memory", 
                    Storage = "512 GB SSD", 
                    OSVersion = "macOS Sonoma (14.2)", 
                    Status = "Repair", 
                    Location = "Remote - Seattle", 
                    AssignedEmployeeId = 3,
                    Barcode = "APL-CNB99887",
                    QrCode = "APL-CNB99887"
                },
                new Device 
                { 
                    Id = 4, 
                    SerialNumber = "HP-CNB44556", 
                    AssetTag = "CTX-DEV-004", 
                    Model = "EliteBook 840 G10", 
                    Manufacturer = "HP", 
                    CPU = "Intel Core i5-1335U", 
                    RAM = "16 GB DDR5", 
                    Storage = "256 GB NVMe SSD", 
                    OSVersion = "Windows 10 Pro (22H2)", 
                    Status = "Inventory", 
                    Location = "IT Storage Rm 2",
                    Barcode = "HP-CNB44556",
                    QrCode = "HP-CNB44556"
                }
            };
            modelBuilder.Entity<Device>().HasData(devices);

            // Policies
            var policies = new List<Policy>
            {
                new Policy { Id = 1, Name = "Require BitLocker", Description = "Devices must have disk encryption active.", Value = "Enabled", TargetType = "Security" },
                new Policy { Id = 2, Name = "Enable Antivirus", Description = "Windows Defender or authorized antivirus must be running.", Value = "Active", TargetType = "Security" },
                new Policy { Id = 3, Name = "Firewall Configuration", Description = "Domain, Private, and Public firewalls must be enabled.", Value = "Enabled", TargetType = "Security" },
                new Policy { Id = 4, Name = "Windows Update Threshold", Description = "Maximum days since last update.", Value = "30", TargetType = "OS" }
            };
            modelBuilder.Entity<Policy>().HasData(policies);

            // Compliance
            var compliance = new List<ComplianceReport>
            {
                new ComplianceReport { Id = 1, DeviceId = 1, IsEncrypted = true, BitLockerStatus = "Enabled", AntivirusStatus = "Running", FirewallStatus = "Active", OverallStatus = "Compliant" },
                new ComplianceReport { Id = 2, DeviceId = 2, IsEncrypted = true, BitLockerStatus = "Enabled", AntivirusStatus = "Running", FirewallStatus = "Active", OverallStatus = "Compliant" },
                new ComplianceReport { Id = 3, DeviceId = 3, IsEncrypted = false, BitLockerStatus = "Disabled", AntivirusStatus = "Stopped", FirewallStatus = "Inactive", OverallStatus = "Non-compliant" },
                new ComplianceReport { Id = 4, DeviceId = 4, IsEncrypted = true, BitLockerStatus = "Enabled", AntivirusStatus = "Running", FirewallStatus = "Active", OverallStatus = "Compliant" }
            };
            modelBuilder.Entity<ComplianceReport>().HasData(compliance);

            // Support Tickets
            var tickets = new List<SupportTicket>
            {
                new SupportTicket
                {
                    Id = 1,
                    Title = "Screen flickering on Latitude 7440",
                    Description = "The monitor flickers off and on intermittently, especially when running heavy graphics software. Device is DEL-CNB12345.",
                    CreatedById = 1, // John Doe
                    AssignedToId = 3, // Tech User
                    Status = "InProgress",
                    Priority = "High",
                    CreatedAt = DateTime.UtcNow.AddDays(-3),
                    UpdatedAt = DateTime.UtcNow.AddDays(-1)
                },
                new SupportTicket
                {
                    Id = 2,
                    Title = "Docker desktop license request",
                    Description = "Need commercial license for Docker Desktop to support project build workflow.",
                    CreatedById = 2, // Alice Smith
                    Status = "Open",
                    Priority = "Medium",
                    CreatedAt = DateTime.UtcNow.AddDays(-1),
                    UpdatedAt = DateTime.UtcNow.AddDays(-1)
                }
            };
            modelBuilder.Entity<SupportTicket>().HasData(tickets);
        }
    }
}
