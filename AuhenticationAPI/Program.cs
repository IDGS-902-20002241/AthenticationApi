using AuhenticationAPI.Configuration;
using AuhenticationAPI.Data;
using AuhenticationAPI.Models;
using AuhenticationAPI.Interfaces;
using AuhenticationAPI.Services;
using System.Linq;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

//Configuracion para una base de datos en SQLServer
builder.Services.AddDbContext<ApplicationDbContext>
	(options => options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

//Configuracion de Identity
builder.Services
	.AddIdentity<ApplicationUser, IdentityRole>(options =>
	{
		options.Password.RequiredLength = 8;
		options.Password.RequireDigit = true;
		options.Password.RequireUppercase = true;
		options.Password.RequireLowercase = true;
		options.Password.RequireNonAlphanumeric = true;

		options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
		options.Lockout.MaxFailedAccessAttempts = 5;
		options.Lockout.AllowedForNewUsers = true;
		options.User.RequireUniqueEmail = true;
		options.SignIn.RequireConfirmedEmail = false;
	})
	.AddEntityFrameworkStores<ApplicationDbContext>()
	.AddDefaultTokenProviders();
//=============================================================================
//                          Configuracopn par JWT
//=============================================================================
builder.Services.Configure<JwtSettings>(
	builder.Configuration.GetSection("JwtSettings"));
var jwtSettings =
	builder.Configuration.GetSection("JwtSettings")
						 .Get<JwtSettings>()!;
builder.Services.AddAuthentication(options =>
{
	options.DefaultAuthenticateScheme =
		JwtBearerDefaults.AuthenticationScheme;
	options.DefaultChallengeScheme =
		JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
	options.RequireHttpsMetadata = false;
	options.SaveToken = true;
	options.TokenValidationParameters =
		new TokenValidationParameters
		{
			ValidateIssuer = true,
			ValidateAudience = true,
			ValidateLifetime = true,
			ValidateIssuerSigningKey = true,
			ValidIssuer = jwtSettings.Issuer,
			ValidAudience = jwtSettings.Audience,
			IssuerSigningKey =
				new SymmetricSecurityKey(
					Encoding.UTF8.GetBytes(jwtSettings.SecretKey)),
			ClockSkew = TimeSpan.Zero
		};
});
//===================================================================
//                         Fin de configuracion de JWT
//===================================================================
builder.Services.AddAuthorization();

// Configuración CORS para permitir llamadas desde la app Angular (dev server por defecto en localhost:4200)
builder.Services.AddCors(options =>
{
	options.AddPolicy("AllowAngularDevClient", policy =>
	{
		// En desarrollo permitir todos los orígenes facilita pruebas desde Angular.
		// En producción reemplazar por orígenes específicos.
		policy.AllowAnyOrigin()
			  .AllowAnyHeader()
			  .AllowAnyMethod();
	});
});

// Configurar serialización JSON para usar camelCase y así coincidir con modelos en front-end
builder.Services.AddControllers()
	.AddJsonOptions(options =>
	{
		options.JsonSerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase;
	});
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
	c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
	{
		Description = "JWT Authorization header using the Bearer scheme. Example: \"Bearer {token}\"",
		Name = "Authorization",
		In = ParameterLocation.Header,
		Type = SecuritySchemeType.Http,
		Scheme = "bearer",
		BearerFormat = "JWT"
	});

	c.AddSecurityRequirement(new OpenApiSecurityRequirement
	{
		{
			new OpenApiSecurityScheme
			{
				Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
			},
			new string[] { }
		}
	});
});

// Registrar servicios de aplicación si no están registrados aún
if (!builder.Services.Any(s => s.ServiceType == typeof(IAuthService)))
{
	builder.Services.AddScoped<IAuthService, AuthService>();
}

if (!builder.Services.Any(s => s.ServiceType == typeof(ITokenService)))
{
	builder.Services.AddScoped<ITokenService, TokenService>();
}

var app = builder.Build();
// Seed de roles: comprobar y crear roles necesarios antes de arrancar la app
await SeedRolesAsync(app);

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{

	app.UseSwagger();
	app.UseSwaggerUI();
	//app.MapOpenApi();
}

app.UseHttpsRedirection();
// Habilitar CORS antes de autenticación/autorización
app.UseCors("AllowAngularDevClient");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();

static async Task SeedRolesAsync(WebApplication app)
{
	using var scope = app.Services.CreateScope();
	var services = scope.ServiceProvider;
	var logger = services.GetRequiredService<ILogger<Program>>();

	var roleManager = services.GetRequiredService<RoleManager<IdentityRole>>();

	string[] roles = new[] { "Usuario", "Admin" };
	foreach (var role in roles)
	{
		if (!await roleManager.RoleExistsAsync(role))
		{
			var result = await roleManager.CreateAsync(new IdentityRole(role));
			if (!result.Succeeded)
			{
				logger.LogError("No se pudo crear el rol {Role}: {Errors}", role, string.Join(',', result.Errors.Select(e => e.Description)));
				throw new Exception($"No se pudo crear el rol {role}: {string.Join(',', result.Errors.Select(e => e.Description))}");
			}
		}
	}
}
