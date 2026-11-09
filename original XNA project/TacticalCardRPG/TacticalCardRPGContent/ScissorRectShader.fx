sampler samp0 : register(s0);
 
float4 scissorRect; 
float2 Viewport;
   
void vs_main(inout float4 color : COLOR0, inout float2 texCoord : TEXCOORD0, inout float4 position : POSITION0)  
{  
   
   // Half pixel offset for correct texel centering.  
   position.xy -= 0.5;  
   
   // Viewport adjustment.  
   position.xy = position.xy / Viewport;  
   position.xy *= float2(2, -2);  
   position.xy -= float2(1, -1);  
}  
 
float4 ps_main(float2 texCoord : TEXCOORD0, float2 vPos : VPOS, float4 c : COLOR0) : COLOR  
{  
	if(vPos.x > scissorRect.x && vPos.x - scissorRect.x < scissorRect.z && vPos.y > scissorRect.y && vPos.y - scissorRect.y < scissorRect.a)
		return c * tex2D(samp0, texCoord);
    else
		return 0;  
}  
 
technique Technique1  
{  
    pass Pass1  
    {  
        VertexShader = compile vs_3_0 vs_main();  
        PixelShader = compile ps_3_0 ps_main();  
    }
} 