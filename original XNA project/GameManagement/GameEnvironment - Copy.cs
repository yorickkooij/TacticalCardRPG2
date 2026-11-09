using System;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework.Input;
using Microsoft.Xna.Framework.Content;
using System.Collections.Generic;
using GameManagement.GameObjects;
using System.Diagnostics;
using GameManagement.Animators;
using UI;

namespace GameManagement
{
    public static class SpritebatchScissor
    {
        static List<Rectangle> rects = new List<Rectangle>();
        static Effect scissor { get { return GameEnvironment.scissorEffect; } }
        public static void clearRects(SpriteBatch s)
        {
            rects.Clear();
            scissor.Parameters["scissorRect"].SetValue(new Vector4(0, 0, GameEnvironment.Resolution.X, GameEnvironment.Resolution.Y));
            scissor.Parameters["Viewport"].SetValue(new Vector2(GameEnvironment.Resolution.X, GameEnvironment.Resolution.Y));
        }
        static void setEffectRect(Rectangle r)
        {
            scissor.Parameters["scissorRect"].SetValue(new Vector4(r.X, r.Y, r.Width, r.Height));
        }
        public static void ScissorRect(this SpriteBatch s, Rectangle? r = null)
        {
            if (r == null)
            {
                if(rects.Count>0)
                    rects.RemoveAt(rects.Count - 1);
                if (rects.Count > 0)
                {
                    setEffectRect(rects[rects.Count - 1]);
                    if(GameEnvironment.DebugMode) Frame.DrawRectangle(s, rects[rects.Count - 1], Color.Yellow);
                }
                else
                {
                    scissor.Parameters["scissorRect"].SetValue(new Vector4(0, 0, GameEnvironment.Resolution.X, GameEnvironment.Resolution.Y));
                }
            }
            else
            {
                if (rects.Count > 0)
                    r = intersect(rects[rects.Count - 1], r);
                if (r != null)
                    rects.Add(r.Value);
                else
                    return;
                setEffectRect(r.Value);
                if (GameEnvironment.DebugMode) Frame.DrawRectangle(s, r.Value, Color.Yellow);
            }
        }
        public static Rectangle? intersect(Rectangle? one, Rectangle? two)
        {
            if (one == null) return two;
            if (two == null) return one;
            if (!one.Value.Intersects(two.Value)) return null;
            int x = Math.Max(one.Value.X, two.Value.X);
            int y = Math.Max(one.Value.Y, two.Value.Y);
            int w = Math.Min(one.Value.Right, two.Value.Right) - x;
            int h = Math.Min(one.Value.Bottom, two.Value.Bottom) - y;
            return new Rectangle(x, y, w, h);
        }
    }
    public class GameEnvironment : Game
    {
        
        protected GraphicsDeviceManager graphics;
        protected static SpriteBatch spriteBatch;
        protected Matrix spriteScale;
        protected static GraphicsDevice staticGraphicsDevice;

        protected static Point resolution, windowedResolution;
        protected static Random random;
        protected static ResourceManager resourceManager;
        protected static Viewport viewPort;
        protected static bool fullScreen, resolutionChanged;

        public static Viewport DefaultViewport;

        protected static List<Timer> timers;

        protected int _totalFramesUpdate = 0;
        protected int _totalFramesDraw = 0;
        protected float _elapsedTimeUpdate = .0f;
        protected float _elapsedTimeDraw = .0f;
        protected static int _fpsUpdate = 0;
        protected static int _fpsDraw = 0;
        protected bool isFullScreen;

        protected Stopwatch swGPU, swUpdate, swDraw;
        protected double elapsedGPU=0, elapsedUpdate=0, elapsedDraw=0;
        
        protected static Vector2 UIScale = Vector2.One;

        public static Vector2 HalfPixel;

        public static bool DebugMode = false;

        public static Effect scissorEffect;

        public static int FPSUpdate
        {
            get { return _fpsUpdate; }
        }

        public static int FPSDraw
        {
            get { return _fpsDraw; }
        }

        public static GraphicsDevice GetStaticGraphicsDevice { get { return staticGraphicsDevice; } }

        public GameEnvironment()
        {
            graphics = new GraphicsDeviceManager(this);
            spriteScale = Matrix.CreateScale(1, 1, 1);
            random = new Random();
            timers = new List<Timer>();
            resourceManager = new ResourceManager(Content);
            swGPU = new Stopwatch( );
            swUpdate = new Stopwatch( );
            swDraw = new Stopwatch();
            windowedResolution = new Point(1280, 720);
            resolutionChanged = true;
            DefaultViewport = new Viewport(new Rectangle(0, 0, 1280, 720));
            //this.TargetElapsedTime = TimeSpan.FromMilliseconds(1000 / 10f); // lock FPS to 10 FPS

            //this.IsFixedTimeStep = false;
            //graphics.SynchronizeWithVerticalRetrace = false;
        }

        /// <summary>
        /// Initialize this game
        /// </summary>
        protected override void Initialize()
        {
            spriteBatch = new SpriteBatch(this.GraphicsDevice);
            staticGraphicsDevice = this.GraphicsDevice;
            base.Initialize();
            scissorEffect = Content.Load<Effect>("ScissorRectShader");
        }

        /// <summary>
        /// Get the resolution of the game window
        /// </summary>
        public static Point Resolution
        {
            get { return GameEnvironment.resolution; }
            set
            {
                UIScale *= (new Vector2(value.X,value.Y)/new Vector2(resolution.X,resolution.Y));
                resolution = value;
                resolutionChanged = true;

                if (ResolutionChanged != null)
                {
                    ResolutionChanged(Resolution);
                }
                foreach (GameState gameState in GameStateManager.Get.GameStates)
                {
                    gameState.ResolutionChanged();
                }
                HalfPixel = new Vector2(.5f / (float)value.X, .5f / (float)value.Y);
            }
        }

        /// <summary>
        /// Get the Random object
        /// </summary>
        public static Random Random
        {
            get { return random; }
        }

        /// <summary>
        /// Get the resourcemanager
        /// </summary>
        public static ResourceManager ResourceManager
        {
            get { return resourceManager; }
        }

        /// <summary>
        /// Set the game to fullscreen
        /// </summary>
        /// <param name="fullscreen"></param>
        public void setFullScreen(bool fullscreen = true)
        {
            if (fullScreen)
            {
                GraphicsDevice gD = GetGraphicsDevice;

                resolution = new Point(gD.Adapter.CurrentDisplayMode.Width, gD.Adapter.CurrentDisplayMode.Height);
            }
            else
            {
                resolution = windowedResolution;
            }

            graphics.PreferredBackBufferWidth = resolution.X;
            graphics.PreferredBackBufferHeight = resolution.Y;
            graphics.IsFullScreen = fullscreen;
            graphics.ApplyChanges();

            Resolution = new Point((int)(resolution.X ), (int)( resolution.Y ));

            InputHelper.Get.Scale = new Vector2((float)GraphicsDevice.Viewport.Width / resolution.X,
                                            (float)GraphicsDevice.Viewport.Height / resolution.Y);
            //spriteScale = Matrix.CreateScale(InputHelper.Get.Scale.X, InputHelper.Get.Scale.Y, 1);
        }

        /// <summary>
        /// Load game content
        /// </summary>
        protected override void LoadContent()
        {
            base.LoadContent();
        }
        public static AnimatorSystem animators = new AnimatorSystem();

        protected override void Update(GameTime gameTime)
        {
            swGPU.Stop( );
            elapsedGPU = swGPU.Elapsed.TotalMilliseconds;
            swUpdate.Restart( );
            animators.Update(gameTime);
            InputHelper.Get.Update(gameTime);
            Sound.SoundManager.Update(gameTime);
            GameStateManager.Get.Update(gameTime);

            Camera.Get.Update(gameTime);

            if (InputHelper.Get.KeyPressed(Keys.P))
                DebugMode = !DebugMode;
            if (fullScreen != isFullScreen || resolutionChanged)
            {
                if (fullScreen)
                {
                    windowedResolution = resolution;
                    GraphicsDevice gD = GetGraphicsDevice;

                    resolution = new Point(gD.Adapter.CurrentDisplayMode.Width, gD.Adapter.CurrentDisplayMode.Height);
                    
                }
                else
                {
                    resolution = windowedResolution;
                }

                Camera.Get.resolution = resolution;
                isFullScreen = fullScreen;
                setFullScreen(isFullScreen);
                resolutionChanged = false;
            }

            foreach (Timer timer in timers)
            {
                if (timer.Active)
                    timer.Update(gameTime);
            }
            UpdateFramerateUpdate(gameTime);
            swUpdate.Stop( );
            elapsedUpdate = swUpdate.Elapsed.TotalMilliseconds;
            staticGraphicsDevice = GraphicsDevice;
        }

        protected void UpdateFramerateDraw(GameTime gameTime)
        {
            _elapsedTimeDraw += (float)gameTime.ElapsedGameTime.TotalMilliseconds;
            _totalFramesDraw++;
            if (_elapsedTimeDraw >= 1000.0f)
            {
                _fpsDraw = _totalFramesDraw;
                _totalFramesDraw = 0;
                _elapsedTimeDraw = 0;
            }
        }

        protected void UpdateFramerateUpdate(GameTime gameTIme)
        {
            _elapsedTimeUpdate += (float)gameTIme.ElapsedGameTime.TotalMilliseconds;
            _totalFramesUpdate++;
            if (_elapsedTimeUpdate >= 1000.0f)
            {
                _fpsUpdate = _totalFramesUpdate;
                _totalFramesUpdate = 0;
                _elapsedTimeUpdate = 0;
            }
        }
        public static List<DrawCall> delayedDrawcalls = new List<DrawCall>(); //things drawn after the rest of the game. Meant for things like cursors 
        protected override void Draw(GameTime gameTime)
        {
            swDraw.Restart( );
            GraphicsDevice.Clear(Color.DarkGreen);
            UpdateFramerateDraw( gameTime);
            SpriteBatchBegin();

            GameStateManager.Get.Draw(gameTime, spriteBatch);
            float totalTime = (float)( elapsedUpdate + elapsedGPU + elapsedDraw );
            if (DebugMode)
            {
                string FPS = String.Format("Elapsed Time (MS): \nUpdate: {0:0.00}\nDraw: {1:0.00}\nGPU: {2:0.00}\n\nTotal: {3:0.000} - ({4:0})\n\nFPS: \nUpdate: {5:00}\nDraw: {6:00}", elapsedUpdate, elapsedDraw, elapsedGPU, totalTime, 1000f / totalTime, _fpsUpdate, _fpsDraw);
                spriteBatch.DrawString(ResourceManager.getResource<SpriteFont>("font1"), FPS, Vector2.Zero, Color.Yellow);
            }
            SpritebatchScissor.clearRects(spriteBatch);
            foreach (DrawCall c in delayedDrawcalls)
                c(spriteBatch);
            delayedDrawcalls.Clear();

            spriteBatch.End();
            swDraw.Stop( );
            elapsedDraw = swDraw.Elapsed.TotalMilliseconds;
            swGPU.Restart( );
        }
        public static void SpriteBatchBegin()
        {
            spriteBatch.Begin(SpriteSortMode.Deferred, BlendState.AlphaBlend, SamplerState.PointClamp, null, null, scissorEffect);
            SpritebatchScissor.clearRects(spriteBatch);
        }
        /// <summary>
        /// Set the display to fullscreen
        /// </summary>
        public static void ToggleFullScreen()
        {
            fullScreen = !fullScreen;
        }

        /// <summary>
        /// Add timer to the timer list
        /// </summary>
        /// <param name="timer"></param>
        public static void AddTimer(Timer timer)
        {
            timers.Add(timer);
        }

        public GraphicsDevice GetGraphicsDevice
        {
            get { return this.GraphicsDevice; }
        }

        public static event ResolutionHandler ResolutionChanged;
        public delegate void ResolutionHandler(Point newResolution);

        public static bool IsFullScreen
        {
            get { return fullScreen; }
            set { fullScreen = value; }
        }

        public static Point WindowedResolution
        {
            get { return windowedResolution; }
            set { windowedResolution = value; }
        }
    }
    public delegate void DrawCall(SpriteBatch s);
}