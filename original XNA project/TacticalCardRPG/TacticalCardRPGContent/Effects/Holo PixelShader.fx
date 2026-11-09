//------------------------------------------- Defines -------------------------------------------

#define Pi 3.14159265

//------------------------------------- Top Level Variables -------------------------------------

// Top level variables can and have to be set at runtime

// Matrices for 3D perspective projection 
float3 LightDirection;
float LightIntensity, AmbientIntensity, SpecularIntensity, Roughness, F0;

Texture2D HoloTex;
Texture2D Tex;

struct PixelShaderInput
{
	float2 Texcoord : TEXCOORD0;
};

SamplerState MeshTextureSampler
{
    Filter = MIN_MAG_MIP_LINEAR;
    AddressU = Wrap;
    AddressV = Wrap;
};

//------------------------------------------ Functions ------------------------------------------

// Implement the Coloring using normals assignment here

float3 Lambertian(float3 normal, float3 color)
{
	return LightIntensity*color*saturate(dot(LightDirection,normal));
}

float3 Ambient(float3 color)
{
	return AmbientIntensity*color;
}

float3 Specular(float3 color, float3 normal)
{
	return SpecularIntensity*color*(1-saturate(dot(LightDirection,normal)));
}

//---------------------------------------- Technique: Simple ----------------------------------------


float4 CookTorrancePixelShader(PixelShaderInput input) : COLOR0
{
	// Most of the normalizing is just to be sure.
	float3 light = normalize(LightDirection);
	float3 normal = float3(0,1,0);
	float4 color = Tex.Sample(MeshTextureSampler, input.Texcoord);
	float4 holo = HoloTex.Sample(MeshTextureSampler, input.Texcoord);
	return holo;
	return float4(Ambient(color.xyz)+Lambertian(normal, color.xyz)+Specular(holo, normal),color.a);
}

technique CookTorrance
{
	pass Pass0
	{
		PixelShader = compile ps_2_0 CookTorrancePixelShader();
	}
}