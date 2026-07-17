using System;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using CotokaX.Api.Models;
using CotokaX.Api.Repositories;

namespace CotokaX.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly CotokaDbContext _db;
        private readonly IConfiguration _config;

        public AuthController(CotokaDbContext db, IConfiguration config)
        {
            _db = db;
            _config = config;
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest request)
        {
            var user = await _db.Users
                .Include(u => u.Role)
                .FirstOrDefaultAsync(u => u.Username == request.Username);

            if (user == null || !VerifyPassword(request.Password, user.PasswordHash))
            {
                return Unauthorized(new { message = "Invalid username or password" });
            }

            if (user.IsMfaEnabled)
            {
                // Return flag to prompt MFA code in UI
                return Ok(new { requiresMfa = true, email = user.Email });
            }

            var token = GenerateJwtToken(user);
            var userDto = new UserDto(user.Id, user.Username, user.Email, user.Role?.Name ?? "Employee", user.IsMfaEnabled);

            return Ok(new AuthResponse(token, userDto));
        }

        [HttpPost("verify-mfa")]
        public async Task<IActionResult> VerifyMfa([FromBody] MfaVerifyRequest request)
        {
            var user = await _db.Users
                .Include(u => u.Role)
                .FirstOrDefaultAsync(u => u.Email == request.Email);

            if (user == null) return NotFound(new { message = "User not found" });

            // Validate code (simulating OTP: code "123456" is always valid for demo)
            if (request.Code != "123456" && request.Code != user.MfaSecret)
            {
                return BadRequest(new { message = "Invalid authentication code" });
            }

            var token = GenerateJwtToken(user);
            var userDto = new UserDto(user.Id, user.Username, user.Email, user.Role?.Name ?? "Employee", user.IsMfaEnabled);

            return Ok(new AuthResponse(token, userDto));
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterRequest request)
        {
            if (await _db.Users.AnyAsync(u => u.Username == request.Username || u.Email == request.Email))
            {
                return BadRequest(new { message = "Username or Email already exists" });
            }

            var user = new User
            {
                Username = request.Username,
                Email = request.Email,
                PasswordHash = HashPassword(request.Password),
                RoleId = request.RoleId,
                IsMfaEnabled = false,
                CreatedAt = DateTime.UtcNow
            };

            _db.Users.Add(user);
            await _db.SaveChangesAsync();

            // Auto-create employee record if employee role
            if (request.RoleId == 4)
            {
                var emp = new Employee
                {
                    Name = request.Username,
                    Email = request.Email,
                    DepartmentId = 3 // Defaults to Engineering
                };
                _db.Employees.Add(emp);
                await _db.SaveChangesAsync();
            }

            var role = await _db.Roles.FindAsync(request.RoleId);
            var userDto = new UserDto(user.Id, user.Username, user.Email, role?.Name ?? "Employee", user.IsMfaEnabled);
            var token = GenerateJwtToken(user);

            return Ok(new AuthResponse(token, userDto));
        }

        [HttpPost("toggle-mfa")]
        public async Task<IActionResult> ToggleMfa([FromQuery] int userId, [FromQuery] bool enable)
        {
            var user = await _db.Users.FindAsync(userId);
            if (user == null) return NotFound(new { message = "User not found" });

            user.IsMfaEnabled = enable;
            if (enable)
            {
                // Generate simple simulated TOTP secret
                user.MfaSecret = "CTX" + Guid.NewGuid().ToString("N").Substring(0, 10).ToUpper();
            }
            else
            {
                user.MfaSecret = null;
            }

            await _db.SaveChangesAsync();

            return Ok(new 
            { 
                message = enable ? "MFA Enabled successfully" : "MFA Disabled successfully",
                secret = user.MfaSecret,
                qrCode = enable ? $"https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=otpauth://totp/CotokaX:{user.Email}?secret={user.MfaSecret}&issuer=CotokaX" : null
            });
        }

        private string GenerateJwtToken(User user)
        {
            var tokenHandler = new JwtSecurityTokenHandler();
            
            // Safe fallback secret for local execution
            var secretKey = _config["Jwt:Key"] ?? "CotokaX_Super_Secret_Authentication_Key_2026";
            var key = Encoding.UTF8.GetBytes(secretKey);

            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(new[]
                {
                    new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                    new Claim(ClaimTypes.Name, user.Username),
                    new Claim(ClaimTypes.Email, user.Email),
                    new Claim(ClaimTypes.Role, user.Role?.Name ?? "Employee")
                }),
                Expires = DateTime.UtcNow.AddDays(7),
                SigningCredentials = new SigningCredentials(new SymmetricSecurityKey(key), SecurityAlgorithms.HmacSha256Signature),
                Issuer = _config["Jwt:Issuer"] ?? "CotokaXApi",
                Audience = _config["Jwt:Audience"] ?? "CotokaXClient"
            };

            var token = tokenHandler.CreateToken(tokenDescriptor);
            return tokenHandler.WriteToken(token);
        }

        private string HashPassword(string pwd)
        {
            using var sha = SHA256.Create();
            var bytes = sha.ComputeHash(Encoding.UTF8.GetBytes(pwd));
            return Convert.ToBase64String(bytes);
        }

        private bool VerifyPassword(string pwd, string storedHash)
        {
            return HashPassword(pwd) == storedHash;
        }
    }
}
