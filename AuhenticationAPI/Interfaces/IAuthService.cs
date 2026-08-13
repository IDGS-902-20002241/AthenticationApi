using AuhenticationAPI.Dto;

namespace AuhenticationAPI.Interfaces
{
	public interface IAuthService
	{
		Task<AuthResponseDto> RegisterAsync(RegisterRequestDto dto);
		Task<AuthResponseDto> LoginAsync(LoginRequestDto dto);

	}
}
