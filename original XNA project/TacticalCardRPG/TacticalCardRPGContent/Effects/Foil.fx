//------------------------------------------- Defines -------------------------------------------

#define Pi 3.14159265

//------------------------------------- Top Level Variables -------------------------------------

// Top level variables can and have to be set at runtime

// Matrices for 3D perspective projection 
float4x4 View, Projection, World;
float3x4 InversedWorld;
float3 LightDirection;
float4 SpecularColor, CameraPosition;
float LightIntensity, AmbientIntensity, SpecularIntensity, AmbientSpecular, Roughness, F0;
Texture Tex, HoloTex;

//---------------------------------- Input / Output structures ----------------------------------

// Each member of the struct has to be given a "semantic", to indicate what kind of data should go in
// here and how it should be treated. Read more about the POSITION0 and the many other semantics in 
// the MSDN library
struct VertexShaderInput
{
	float4 Position3D : POSITION0;
	float4 NormalIn : NORMAL0;
	float2 Texcoord : TEXCOORD0;
};

// The output of the vertex shader. After being passed through the interpolator/rasterizer it is also 
// the input of the pixel shader. 
// Note 1: The values that you pass into this struct in the vertex shader are not the same as what 
// you get as input for the pixel shader. A vertex shader has a single vertex as input, the pixel 
// shader has 3 vertices as input, and lets you determine the color of each pixel in the triangle 
// defined by these three vertices. Therefor, all the values in the struct that you get as input for 
// the pixel shaders have been linearly interpolated between there three vertices!
// Note 2: You cannot use the data with the POSITION0 semantic in the pixel shader.

struct VertexShaderOutput
{
	float4 Position2D : POSITION0;
	float3 NormalOut : TEXCOORD1;
	float4 Position3D : TEXCOORD0;
	float2 Texcoord : TEXCOORD2;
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

float3 Specular(float3 Normal, float3 viewDir, float3 color)
{
	float3 half = normalize(LightDirection+viewDir);

	//half and viewDir are both unit vectors, which implies their dot product is the cosine of the angle between them.
	

	float HxN = dot(half,Normal);
	float ExN = dot(viewDir, Normal);
	float ExH = dot(viewDir, half);
	float LxN = dot(LightDirection,Normal);

	float a = acos(HxN);
	float m2 = pow(Roughness,2);
	float D = exp(-pow(tan(a),2)/m2)/(Pi*m2*pow(cos(a),4));

	float Fressnel = F0+(1-F0)*pow(1-ExH,5);

	float geometricAttenuation = min(1,min((2*HxN*ExN)/ExH,(2*HxN*LxN)/ExH));

	return AmbientSpecular*color + SpecularIntensity*saturate(color * ((D*Fressnel*geometricAttenuation)/ExN));
}

//---------------------------------------- Technique: Simple ----------------------------------------

VertexShaderOutput CookTorranceVertexShader(VertexShaderInput input)
{
	// Allocate an empty output struct
	VertexShaderOutput output = (VertexShaderOutput)0;

	// Do the matrix multiplications for perspective projection and the world transform
	float4 worldPosition = mul(input.Position3D, World);
    float4 viewPosition  = mul(worldPosition, View);
	output.Position2D    = mul(viewPosition, Projection);

	// De Normal wordt gewoon doorgegeven.
    //output.NormalOut = normalize(mul((float3x3)World,input.NormalIn.xyz));
	output.NormalOut = mul((float3x3)InversedWorld,input.NormalIn.xyz);

	output.Position3D = input.Position3D;

	output.Texcoord = input.Texcoord;

	return output;
}
sampler2D tex = sampler_state{ Texture = Tex; };
sampler2D holotex = sampler_state{ Texture = HoloTex; };

float4 CookTorrancePixelShader(VertexShaderOutput input) : COLOR0
{
	// Most of the normalizing is just to be sure.
	float3 light = normalize(LightDirection);
	float3 viewDir = normalize(CameraPosition-input.Position3D);
	float3 normal = normalize(input.NormalOut);
	float4 color = tex2D(tex,input.Texcoord);
	if(color.a==0)return 0;
	return float4(Ambient(color.xyz)+Lambertian(normal, color.xyz)+Specular(normal, viewDir, tex2D(holotex,input.Texcoord)),1);
}

technique CookTorrance
{
	pass Pass0
	{
		VertexShader = compile vs_3_0 CookTorranceVertexShader();
		PixelShader  = compile ps_3_0 CookTorrancePixelShader();
	}
}