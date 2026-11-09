using System;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;

namespace GameManagement.GameObjects
{
    public class SpriteGameObject : GameObject
    {
        protected Texture2D sprite;
        protected bool mirror;
        protected Vector2 origin;
        protected Vector2 bbScale;
        protected bool mirrorVertical;
        public Color drawColor = Color.White;
        public float scale = 1,rotation = 0;

        public SpriteGameObject(string spriteAssetName, int layer = 0, string id = "", int sheetIndex = 0)
            : base(id)
        {
            Visible = true;
            sprite = GameEnvironment.ResourceManager.getResource<Texture2D>(spriteAssetName);
            bbScale = Vector2.One;
            origin = Center;
        }
        public SpriteGameObject(Texture2D sprite, int layer = 0, string id = "", int sheetIndex = 0)
            : base(id)
        {
            Visible = true;
            this.sprite = sprite;
            bbScale = Vector2.One;
            origin = Center;
        }

        /// <summary>
        /// Draw this sprite
        /// </summary>
        /// <param name="gameTime"></param>
        /// <param name="spriteBatch"></param>
        public override void Draw(GameTime gameTime, SpriteBatch spriteBatch)
        {
            if (Visible && sprite != null)
            {
                spriteBatch.Draw(sprite, DrawPosition, null, drawColor, rotation, origin, scale, mirror ? SpriteEffects.FlipHorizontally : SpriteEffects.None, 0);
            }
        }

        /// <summary>
        /// Get the current sprite
        /// </summary>
        public Texture2D Sprite
        {
            get { return sprite; }
        }

        /// <summary>
        /// Get the center of this sprite
        /// </summary>
        public Vector2 Center
        {
            get { return new Vector2(sprite.Width, sprite.Height) / 2; }
        }

        /// <summary>
        /// Get or set the spritesheet used by this object
        /// </summary>

        /// <summary>
        /// Get the mirror value of this sprite
        /// </summary>
        public bool Mirror
        {
            get { return mirror; }
            set { mirror = value; }
        }

        /// <summary>
        /// Get the vertical mirror value of this sprite
        /// </summary>
        public bool MirrorVertical
        {
            get { return mirrorVertical; }
            set { mirrorVertical = value; }
        }

        /// <summary>
        /// Get the origin of this sprite
        /// </summary>
        public Vector2 Origin
        {
            get { return this.origin; }
            set { this.origin = value; }
        }

        /// <summary>
        /// BBScale
        /// </summary>
        public Vector2 BBScale
        {
            get
            {
                return bbScale;
            }
            set
            {
                bbScale = value;
            }
        }

        /// <summary>
        /// Get the boundingbox of this sprite
        /// </summary>
        public override Rectangle BoundingBox
        {
            get
            {
                int left = (int)Math.Round(GlobalPosition.X - Origin.X + Width * (1 - bbScale.X) / 2);
                int top = (int)Math.Round(GlobalPosition.Y - Origin.Y + Height * (1 - bbScale.Y) / 2);
                return new Rectangle(left, top, (int)(Width * bbScale.X), (int)(Height * bbScale.Y));
            }

        }
    }
}
