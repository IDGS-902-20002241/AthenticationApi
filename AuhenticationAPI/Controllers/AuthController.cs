using AuhenticationAPI.Dto;
using AuhenticationAPI.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Security.Claims;

namespace AuhenticationAPI.Controllers
{
	[ApiController]
	[Route("api/auth")]
	public class AuthController : ControllerBase
	{
		private readonly IAuthService _authService;

		public AuthController(IAuthService authService)
		{
			_authService = authService;
		}

		[Authorize]
		[HttpGet("profile")]
		public IActionResult Profile()
		{
			var claims = User.Claims;

			var id = claims.FirstOrDefault(c => c.Type == JwtRegisteredClaimNames.Sub)?.Value
				?? claims.FirstOrDefault(c => c.Type == ClaimTypes.NameIdentifier)?.Value;

			var email = claims.FirstOrDefault(c => c.Type == JwtRegisteredClaimNames.Email)?.Value
				?? claims.FirstOrDefault(c => c.Type == ClaimTypes.Email)?.Value;

			var nombre = claims.FirstOrDefault(c => c.Type == ClaimTypes.Name)?.Value;

			var roles = claims.Where(c => c.Type == ClaimTypes.Role).Select(c => c.Value).ToList();

			return Ok(new { Id = id, Email = email, NombreCompleto = nombre, Roles = roles });
		}

		[HttpPost("register")]
		public async Task<IActionResult> Register([FromBody] RegisterRequestDto dto)
		{
			if (!ModelState.IsValid)
				return BadRequest(ModelState);

			var result = await _authService.RegisterAsync(dto);

			if (result.Success)
				return Ok(result);

			// Devolver 400 Bad Request cuando la lógica de registro falla
			return BadRequest(result);
		}

		[HttpPost("login")]
		public async Task<IActionResult> Login([FromBody] LoginRequestDto dto)
		{
			if (!ModelState.IsValid)
				return BadRequest(ModelState);

			var result = await _authService.LoginAsync(dto);

			if (result.Success)
				return Ok(result);

			// Credenciales inválidas -> 401 Unauthorized
			return Unauthorized(result);
		}
	}
}
