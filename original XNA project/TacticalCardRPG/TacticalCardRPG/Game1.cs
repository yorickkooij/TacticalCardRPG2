using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Audio;
using Microsoft.Xna.Framework.Content;
using Microsoft.Xna.Framework.GamerServices;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework.Input;
using Microsoft.Xna.Framework.Media;
using GameManagement;
using TacticalCardRPG.Cards;
using GameManagement.Sound;

namespace TacticalCardRPG
{
    /// <summary>
    /// This is the main type for your game
    /// </summary>
    public class Game1 : GameManagement.GameEnvironment
    {
        Texture2D cursor;

        public Game1()
        {
            Content.RootDirectory = "Content";
        }

        protected override void Initialize()
        {
            base.Initialize();
            // TODO: Add your initialization logic here
            ResourceManager r = GameEnvironment.ResourceManager;
            Card.nature = r.getResource<Texture2D>("Cards/card_nature");
            Card.manmade = r.getResource<Texture2D>("Cards/card_manmade");
            Card.building = r.getResource<Texture2D>("Cards/card_building");
            Card.unit = r.getResource<Texture2D>("Cards/card_unit");
            cursor = GameEnvironment.ResourceManager.getResource<Texture2D>("cursor");
            GameEnvironment.Resolution = new Point(1200, 800);
            GameStateManager.Get.AddGameState("PlayingMode", new PlayingMode());
            GameStateManager.Get.AddGameState("DeckConstructMode", new DeckConstructMode());
            GameStateManager.Get.AddGameState("HoloTestMode", new HoloTestMode());
            GameStateManager.Get.AddGameState("MapEditorMode", new MapEditorMode());
            GameStateManager.Get.CurrentGameStateName = "DeckConstructMode";

            SoundManager.FXVolume = 1;
        }
        protected override void LoadContent()
        {
            // Create a new SpriteBatch, which can be used to draw textures.

            spriteBatch = new SpriteBatch(GraphicsDevice);

            // TODO: use this.Content to load your game content here
        }
        protected override void UnloadContent()
        {
            // TODO: Unload any non ContentManager content here
        }

        protected override void Update(GameTime gameTime)
        {
            // Allows the game to exit
            if (InputHelper.Get.IsKeyDown(Keys.Escape))
                this.Exit();
            if (InputHelper.Get.KeyPressed(Keys.F5))
                GameEnvironment.IsFullScreen = !GameEnvironment.IsFullScreen;
            if (InputHelper.Get.KeyPressed(Keys.Tab))
            {
                if (GameStateManager.Get.CurrentGameStateName == "PlayingMode") GameStateManager.Get.CurrentGameStateName = "DeckConstructMode";
                else GameStateManager.Get.CurrentGameStateName = "PlayingMode";
            }
            base.Update(gameTime);
            

        }

        protected override void Draw(GameTime gameTime)
        {
            GraphicsDevice.Clear(Color.CornflowerBlue);
            int zoom = 1;
            base.Draw(gameTime);
            GraphicsDevice.SetRenderTarget(null);

            spriteBatch.Begin(SpriteSortMode.Immediate, BlendState.AlphaBlend, SamplerState.PointClamp, DepthStencilState.None, RasterizerState.CullCounterClockwise);
            Rectangle mouseRect = new Rectangle((int)InputHelper.Get.MPos.X / zoom, (int)InputHelper.Get.MPos.Y / zoom, 60 / zoom, 60 / zoom);
            Rectangle source = new Rectangle(InputHelper.Get.MouseLeftButtonDown() ? 32 : 0, 0, 30, 30);
            spriteBatch.Draw(cursor, mouseRect, source, Color.White);
            spriteBatch.End();
        }
    }
}
