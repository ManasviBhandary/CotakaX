using System;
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
    public class SoftwareController : ControllerBase
    {
        private readonly CotokaDbContext _db;
        private readonly SoftwareDeployer _deployer;

        public SoftwareController(CotokaDbContext db, SoftwareDeployer deployer)
        {
            _db = db;
            _deployer = deployer;
        }

        [HttpGet]
        public async Task<IActionResult> GetPackages()
        {
            var packages = await _db.SoftwarePackages.ToListAsync();
            return Ok(packages);
        }

        [HttpPost("deploy")]
        public async Task<IActionResult> DeploySoftware([FromBody] SoftwareInstallRequest request)
        {
            var device = await _db.Devices.FindAsync(request.DeviceId);
            var package = await _db.SoftwarePackages.FindAsync(request.SoftwarePackageId);

            if (device == null || package == null)
            {
                return BadRequest(new { message = "Invalid Device ID or Software Package ID" });
            }

            // Start simulated background install
            _deployer.StartDeployment(request.DeviceId, request.SoftwarePackageId);

            return Accepted(new { message = $"Software deployment job for '{package.Name}' triggered successfully." });
        }

        [HttpGet("installations/{deviceId}")]
        public async Task<IActionResult> GetInstallations(int deviceId)
        {
            var list = await _db.SoftwareInstallations
                .Include(si => si.SoftwarePackage)
                .Where(si => si.DeviceId == deviceId)
                .ToListAsync();

            return Ok(list);
        }
    }
}
