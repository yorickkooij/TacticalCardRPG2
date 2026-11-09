using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Content;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework.Input;
using GameManagement;
using TacticalCardRPG.Cards;
using UI;
using GameManagement.GameObjects;
using TacticalCardRPG.UI;
using TacticalCardRPG.TurnManagement;
using GameManagement.Sound;
using GameManagement.UI;
using CardBluePrints;
using GameManagement.Animators;


namespace TacticalCardRPG
{
    class HoloTestMode : GameState
    {
        Texture2D front, back;
        VertexPositionNormalTexture[] cardFront, cardBack;
        Effect HoloEffect;
        ThreeDCamera Camera;
        Vector3 Rotations = Vector3.Zero;
        Vector3 Position;
        float scale = 1f;

        static Texture holoback = GameEnvironment.ResourceManager.getResource<Texture2D>("Effects/foil texture");
        static Texture holo = GameEnvironment.ResourceManager.getResource<Texture2D>("Effects/holo");
        static Texture reverseholo = GameEnvironment.ResourceManager.getResource<Texture2D>("Effects/reverse holo");

        public HoloTestMode()
            : base("HoloTestMode")
        {
            Resize();
            HoloEffect = InitializeFoil();
            this.Camera = new ThreeDCamera(new Vector3(0, 0, 100), new Vector3(0, 0, -1), new Vector3(0, 1, 0));

            makeModel(CardBluePrint.MakeCard("Archer"));
            Bounce();
        }
        public override void onActivation()
        {
            base.onActivation();

            //SoundManager.PlaySong("Music/lucmusic");
        }
        public override void Update(GameTime gameTime)
        {
            base.Update(gameTime);
            Camera.Update(gameTime);
            //Vector2 rotationstuff = InputHelper.Get.MPos - GameEnvironment.Resolution.Vector2() / 2;
            //rotationstuff /= (GameEnvironment.Resolution.Vector2() / 2);
            //Rotations.Y = rotationstuff.X * (float)Math.PI/2;
            //Rotations.X = (float)Math.PI / 2 + rotationstuff.Y * (float)Math.PI/2;
        }
        public override void Draw(GameTime gameTime, SpriteBatch spriteBatch)
        {
            //spriteBatch.Draw(front, Vector2.Zero, Color.White);
            //spriteBatch.End();
            //spriteBatch.Begin(SpriteSortMode.FrontToBack, BlendState.Additive, SamplerState.AnisotropicClamp, DepthStencilState.None, RasterizerState.CullClockwise);
            DrawModel();
            base.Draw(gameTime, spriteBatch);

        }
        void Bounce()
        {
            Vector3 old = Rotations;
            Vector3 rotateTo = new Vector3(4 * (float)Math.PI, 4 * (float)Math.PI, -old.Z + (float)(GameEnvironment.Random.NextDouble() - .5));
            new Animator(2f, Easing.EaseOut(EasingType.Sine), (float x) => { scale = x; });
            new Animator(2f, Easing.EaseIn(EasingType.Quadratic), (float x) => { Rotations.Y = old.Y + x * rotateTo.Y; Rotations.Z = old.Z + x * rotateTo.Z; });
            new Animator(2f, Easing.EaseIn(EasingType.Quartic), (float x) => { scale = x; Rotations.X = old.X + x * rotateTo.X; },
                () => new Animator(.33f, Easing.EaseInOutReverse(EasingType.Cubic), (float x) => { scale = 1f + .1f * x; },
                    () => new Waiter(.2f, Bounce)));
        }
        public override void ResolutionChanged()
        {
            Resize();
        }
        public void Resize()
        {
        }
        void makeModel(Card c)
        {
            front = c.getRenderedCard;
            back = c.getRenderedBack;
            int size = 20;
            Vector3 Normal = new Vector3(0, 1, 0);
            Vector3 Normal2 = new Vector3(0, -1, 0);

            Vector3 LeftTop = new Vector3(-size, 0, -size);
            Vector3 RightTop = new Vector3(size, 0, -size);
            Vector3 RightBottom = new Vector3(size, 0, size);
            Vector3 LeftBottom = new Vector3(-size, 0, size);
            cardFront = new VertexPositionNormalTexture[]{
                new VertexPositionNormalTexture(LeftTop, Normal, new Vector2(0,0)),
                new VertexPositionNormalTexture(RightTop, Normal, new Vector2(1,0)),
                new VertexPositionNormalTexture(RightBottom, Normal, new Vector2(1,1)),
                new VertexPositionNormalTexture(LeftTop, Normal, new Vector2(0,0)),
                new VertexPositionNormalTexture(RightBottom, Normal, new Vector2(1,1)),
                new VertexPositionNormalTexture(LeftBottom, Normal, new Vector2(0,1)),
            };
            cardBack = new VertexPositionNormalTexture[]{
                new VertexPositionNormalTexture(RightTop, Normal2, new Vector2(0,0)),
                new VertexPositionNormalTexture(LeftTop, Normal2, new Vector2(1,0)),
                new VertexPositionNormalTexture(LeftBottom, Normal2, new Vector2(1,1)),
                new VertexPositionNormalTexture(RightTop, Normal2, new Vector2(0,0)),
                new VertexPositionNormalTexture(LeftBottom, Normal2, new Vector2(1,1)),
                new VertexPositionNormalTexture(RightBottom, Normal2, new Vector2(0,1)),
            };
            Rotations.X = (float)Math.PI / 2;
            //Rotations.Z = (float)Math.PI / 4;
            Position.Y = 10;
        }
        private void SetWorldMatrix()
        {
            Matrix world = Matrix.CreateScale(scale);
            Matrix rotX = Matrix.CreateRotationX(Rotations.X);
            Matrix rotY = Matrix.CreateRotationY(Rotations.Y);
            Matrix rotZ = Matrix.CreateRotationZ(Rotations.Z);
            Matrix pos = Matrix.CreateTranslation(Position);

            world = world * rotX * rotY * rotZ * pos;
            HoloEffect.Parameters["World"].SetValue(world);
            HoloEffect.Parameters["InversedWorld"].SetValue(Matrix.Invert(world));
        }
        private void DrawModel()
        {
            SetWorldMatrix();
            Camera.SetEffectParameters(HoloEffect);
            HoloEffect.Parameters["HoloTex"].SetValue(reverseholo);
            HoloEffect.Parameters["Tex"].SetValue(front);
            foreach (EffectPass pass in HoloEffect.CurrentTechnique.Passes)
            {
                pass.Apply();
                GameEnvironment.GetStaticGraphicsDevice.DrawUserPrimitives<VertexPositionNormalTexture>(PrimitiveType.TriangleList, cardFront, 0, 2);
            }
            HoloEffect.Parameters["Tex"].SetValue(back);
            HoloEffect.Parameters["HoloTex"].SetValue(holoback);
            foreach (EffectPass pass in HoloEffect.CurrentTechnique.Passes)
            {
                pass.Apply();
                GameEnvironment.GetStaticGraphicsDevice.DrawUserPrimitives<VertexPositionNormalTexture>(PrimitiveType.TriangleList, cardBack, 0, 2);
            }
        }
        public static Effect InitializeFoil()
        {
            Effect x = GameEnvironment.ResourceManager.getResource<Effect>("Effects/Foil");

            Vector3 lightdir = new Vector3(-1, 1, 1);
            lightdir.Normalize();

            x.Parameters["LightDirection"].SetValue(lightdir);
            x.Parameters["SpecularColor"].SetValue(Color.White.ToVector4());
            x.Parameters["LightIntensity"].SetValue(.8f);
            x.Parameters["AmbientIntensity"].SetValue(.2f);
            x.Parameters["AmbientSpecular"].SetValue(.1f);
            x.Parameters["SpecularIntensity"].SetValue(.8f);
            x.Parameters["Roughness"].SetValue(.5f);
            x.Parameters["F0"].SetValue(1.2f);
            x.Parameters["World"].SetValue(Matrix.CreateScale(1f));
            x.Parameters["InversedWorld"].SetValue(Matrix.Invert(x.Parameters["World"].GetValueMatrix()));

            x.Parameters["HoloTex"].SetValue(holoback);

            string techName = "CookTorrance";
            x.CurrentTechnique = x.Techniques[techName];

            return x;
        }
        public static Effect PixelFoil()
        {
            Effect x = GameEnvironment.ResourceManager.getResource<Effect>("Effects/Holo PixelShader");

            Vector3 lightdir = new Vector3(-1, 1, 1);
            lightdir.Normalize();

            x.Parameters["LightDirection"].SetValue(lightdir);
            x.Parameters["LightIntensity"].SetValue(1f);
            x.Parameters["AmbientIntensity"].SetValue(.2f);
            x.Parameters["SpecularIntensity"].SetValue(.5f);
            x.Parameters["Roughness"].SetValue(.5f);
            x.Parameters["F0"].SetValue(.8f);

            x.Parameters["HoloTex"].SetValue(holoback);

            string techName = "CookTorrance";
            x.CurrentTechnique = x.Techniques[techName];

            return x;
        }
    }
}
