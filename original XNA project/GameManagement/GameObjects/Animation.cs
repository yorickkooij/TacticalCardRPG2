using System;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;

namespace GameManagement.GameObjects
{
    public class Animation:GameObject
    {
        protected Texture2D sheet;
        protected int sheetRows, sheetColumns, frameCount;
        protected float frameTime;
        protected float sinceLastFrame;
        protected Point spriteSize;
        protected int frame;

        protected bool still = false, loop = true;

        public Animation(Texture2D spriteSheet,int sheetRows, int sheetColumns, int frames, float frameTime = .2f)
            :base("")
        {
            sheet = spriteSheet;
            this.sheetRows = sheetRows;
            this.sheetColumns = sheetColumns;
            this.frameCount = frames;
            this.frameTime = frameTime;
            spriteSize = new Point(spriteSheet.Width / sheetColumns, spriteSheet.Height / sheetRows);
            Width = spriteSize.X;
            Height = spriteSize.Y;
        }
        public Animation(string assetName, int sheetRows, int sheetColumns, int frames, float frameTime = .2f)
            : this(GameEnvironment.ResourceManager.getResource<Texture2D>(assetName), sheetRows, sheetColumns, frames, frameTime) { }

        public void Draw(Vector2 position, SpriteBatch s)
        {
            int xplace = frame % sheetColumns;
            int yplace = (frame / sheetColumns) % sheetRows;
            Rectangle spriteBox = new Rectangle(spriteSize.X * xplace, spriteSize.Y * yplace, spriteSize.X, spriteSize.Y);
            s.Draw(sheet, position, spriteBox, Color.White);
        }
        public void Draw(Vector2 position, SpriteBatch s, float scale)
        {
            int xplace = frame % sheetColumns;
            int yplace = (frame / sheetColumns) % sheetRows;
            Rectangle spriteBox = new Rectangle(spriteSize.X * xplace, spriteSize.Y * yplace, spriteSize.X, spriteSize.Y);
            s.Draw(sheet, position, spriteBox, Color.White, 0, Vector2.Zero, scale, SpriteEffects.None, 0);
        }
        public void CustomDraw(Vector2 position, SpriteBatch s, float scale, float rotation = 0, float alpha = 1)
        {
            int xplace = frame % sheetColumns;
            int yplace = (frame / sheetColumns) % sheetRows;

            Vector2 origin = new Vector2(spriteSize.X / 2, spriteSize.Y / 2);

            Rectangle spriteBox = new Rectangle(spriteSize.X * xplace, spriteSize.Y * yplace, spriteSize.X, spriteSize.Y);
            s.Draw(sheet, position, spriteBox, Color.White*alpha, rotation, origin, scale, SpriteEffects.None, 0);
        }
        public void Draw(Rectangle position, SpriteBatch s)
        {
            int xplace = frame % sheetColumns;
            int yplace = (frame / sheetColumns) % sheetRows;
            Rectangle spriteBox = new Rectangle(spriteSize.X * xplace, spriteSize.Y * yplace, spriteSize.X, spriteSize.Y);
            s.Draw(sheet, position, spriteBox, Color.White);
        }
        public override void Update(GameTime gameTime)
        {
            base.Update(gameTime);
            sinceLastFrame += (float)gameTime.ElapsedGameTime.TotalSeconds;
            while (sinceLastFrame > frameTime&&!still)
            {
                sinceLastFrame -= frameTime;
                if (loop)
                    frame = (frame + 1) % frameCount;
                else
                    frame = Math.Min(frameCount, frame + 1);
            }
        }
        public int Frame
        {
            get { return frame; }
            set { frame = value % frameCount; }
        }
        public void Reset(bool still = false, bool loop = true)
        {
            this.still = still;
            this.loop = loop;

            frame = 0;
            sinceLastFrame = 0;
        }
    }
}
