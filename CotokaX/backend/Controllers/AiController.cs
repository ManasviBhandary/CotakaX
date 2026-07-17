using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using CotokaX.Api.Models;
using CotokaX.Api.Services;

namespace CotokaX.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AiController : ControllerBase
    {
        private readonly AiAssistantService _aiService;

        public AiController(AiAssistantService aiService)
        {
            _aiService = aiService;
        }

        [HttpPost("ask")]
        public async Task<IActionResult> AskQuestion([FromBody] AiQuestionRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Question))
            {
                return BadRequest(new { message = "Question cannot be blank" });
            }

            var result = await _aiService.ProcessQuestionAsync(request.Question);
            return Ok(result);
        }
    }
}
