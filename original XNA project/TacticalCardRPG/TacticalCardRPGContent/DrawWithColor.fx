texture object;
float pixelsize;
float4 OutlineColor;
float4 DrawColor;
float owncolor;

sampler Sampler = sampler_state{Texture = object;};

struct PixelShaderInput
{
    float4 TextureCoords: TEXCOORD0;
};

float4 PixelShaderFunction(PixelShaderInput input) : COLOR0
{
    float2 texCoord = input.TextureCoords;

    float4 mainColor = tex2D(Sampler, texCoord);
	if(mainColor.a==0)
	{
		float2 left = float2(texCoord.x-pixelsize,texCoord.y);
		float2 right = float2(texCoord.x+pixelsize,texCoord.y);
		float2 up = float2(texCoord.x,texCoord.y-pixelsize);
		float2 down = float2(texCoord.x,texCoord.y+pixelsize);

		if(tex2D(Sampler, left).a>0||tex2D(Sampler, right).a>0||tex2D(Sampler, up).a>0||tex2D(Sampler, down).a>0)
		{
			return OutlineColor;
		}
	}
    return 1-owncolor*DrawColor + owncolor*mainColor;
}

technique Technique1
{
    pass Pass1
    {
        PixelShader = compile ps_2_0 PixelShaderFunction();
    }
}
