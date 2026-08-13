using AuhenticationAPI.Models;

namespace AuhenticationAPI.Interfaces
{
	public interface ITokenService
	{
		Task<string> CreateTokenAsync(ApplicationUser user);
		string GenerateRefreshToken();

	}
}
