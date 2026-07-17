-- CotokaX Relational Database Schema Schema (SQL Server / SQLite)

-- Roles Table
CREATE TABLE Roles (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    Name TEXT NOT NULL UNIQUE
);

-- Departments Table
CREATE TABLE Departments (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    Name TEXT NOT NULL UNIQUE
);

-- Users Table
CREATE TABLE Users (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    Username TEXT NOT NULL UNIQUE,
    Email TEXT NOT NULL UNIQUE,
    PasswordHash TEXT NOT NULL,
    RoleId INTEGER NOT NULL,
    IsMfaEnabled INTEGER DEFAULT 0,
    MfaSecret TEXT NULL,
    CreatedAt TEXT NOT NULL,
    FOREIGN KEY(RoleId) REFERENCES Roles(Id)
);

-- Employees Table
CREATE TABLE Employees (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    Name TEXT NOT NULL,
    Email TEXT NOT NULL UNIQUE,
    DepartmentId INTEGER NOT NULL,
    AzureAdId TEXT NULL,
    FOREIGN KEY(DepartmentId) REFERENCES Departments(Id)
);

-- Devices Table
CREATE TABLE Devices (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    SerialNumber TEXT NOT NULL UNIQUE,
    AssetTag TEXT NOT NULL UNIQUE,
    Model TEXT NOT NULL,
    Manufacturer TEXT NOT NULL,
    CPU TEXT NOT NULL,
    RAM TEXT NOT NULL,
    Storage TEXT NOT NULL,
    OSVersion TEXT NOT NULL,
    PurchaseDate TEXT NOT NULL,
    WarrantyExpiration TEXT NOT NULL,
    Status TEXT NOT NULL, -- Procurement, Approval, Purchase, Inventory, Assignment, Configuration, SoftwareInstallation, Maintenance, Repair, Return, Retired
    Location TEXT NOT NULL,
    Barcode TEXT NULL,
    QrCode TEXT NULL,
    AssignedEmployeeId INTEGER NULL,
    UpdatedAt TEXT NOT NULL,
    FOREIGN KEY(AssignedEmployeeId) REFERENCES Employees(Id)
);

-- DeviceAssignments Table
CREATE TABLE DeviceAssignments (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    DeviceId INTEGER NOT NULL,
    EmployeeId INTEGER NOT NULL,
    AssignedDate TEXT NOT NULL,
    ReturnedDate TEXT NULL,
    Notes TEXT NULL,
    FOREIGN KEY(DeviceId) REFERENCES Devices(Id),
    FOREIGN KEY(EmployeeId) REFERENCES Employees(Id)
);

-- SoftwarePackages Table
CREATE TABLE SoftwarePackages (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    Name TEXT NOT NULL,
    Version TEXT NOT NULL,
    Category TEXT NOT NULL,
    Publisher TEXT NOT NULL,
    InstallerUrl TEXT NOT NULL,
    IsRequired INTEGER DEFAULT 0
);

-- SoftwareInstallations Table
CREATE TABLE SoftwareInstallations (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    DeviceId INTEGER NOT NULL,
    SoftwarePackageId INTEGER NOT NULL,
    InstalledDate TEXT NOT NULL,
    Status TEXT NOT NULL, -- Pending, Downloading, Installing, Installed, Failed
    ErrorMessage TEXT NULL,
    FOREIGN KEY(DeviceId) REFERENCES Devices(Id),
    FOREIGN KEY(SoftwarePackageId) REFERENCES SoftwarePackages(Id)
);

-- SupportTickets Table
CREATE TABLE SupportTickets (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    Title TEXT NOT NULL,
    Description TEXT NOT NULL,
    CreatedById INTEGER NOT NULL,
    AssignedToId INTEGER NULL,
    Status TEXT NOT NULL, -- Open, Assigned, InProgress, Resolved, Closed
    Priority TEXT NOT NULL, -- Low, Medium, High, Critical
    CreatedAt TEXT NOT NULL,
    UpdatedAt TEXT NOT NULL,
    ResolutionNotes TEXT NULL,
    FOREIGN KEY(CreatedById) REFERENCES Employees(Id),
    FOREIGN KEY(AssignedToId) REFERENCES Users(Id)
);

-- MaintenanceLogs Table
CREATE TABLE MaintenanceLogs (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    DeviceId INTEGER NOT NULL,
    PerformedById INTEGER NOT NULL,
    Description TEXT NOT NULL,
    Cost REAL NOT NULL,
    MaintenanceDate TEXT NOT NULL,
    Notes TEXT NULL,
    FOREIGN KEY(DeviceId) REFERENCES Devices(Id),
    FOREIGN KEY(PerformedById) REFERENCES Users(Id)
);

-- Policies Table
CREATE TABLE Policies (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    Name TEXT NOT NULL,
    Description TEXT NOT NULL,
    Value TEXT NOT NULL,
    TargetType TEXT NOT NULL
);

-- ComplianceReports Table
CREATE TABLE ComplianceReports (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    DeviceId INTEGER NOT NULL,
    IsEncrypted INTEGER NOT NULL,
    BitLockerStatus TEXT NOT NULL,
    AntivirusStatus TEXT NOT NULL,
    FirewallStatus TEXT NOT NULL,
    LastWindowsUpdate TEXT NOT NULL,
    LastScanDate TEXT NOT NULL,
    OverallStatus TEXT NOT NULL,
    FOREIGN KEY(DeviceId) REFERENCES Devices(Id)
);

-- AuditLogs Table
CREATE TABLE AuditLogs (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    UserId INTEGER NULL,
    Action TEXT NOT NULL,
    EntityName TEXT NOT NULL,
    EntityId INTEGER NULL,
    Timestamp TEXT NOT NULL,
    Details TEXT NOT NULL,
    FOREIGN KEY(UserId) REFERENCES Users(Id)
);
