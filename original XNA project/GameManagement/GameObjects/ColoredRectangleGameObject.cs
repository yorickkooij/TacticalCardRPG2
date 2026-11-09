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
using UI;

namespace GameManagement.GameObjects
{
    public class ColoredRectangle : GameObject
    {
        public Color color;
        Texture2D pixel = Settings.pixel;
        public Point size;

        public ColoredRectangle(Point size, Color color)
            : base("")
        {
            this.size = size;
            this.color = color;
        }
        public override void Draw(GameTime gameTime, SpriteBatch s)
        {
            base.Draw(gameTime, s);
            Rectangle r = new Rectangle((int)position.X, (int)position.Y, size.X, size.Y);
            s.Draw(pixel, r, null, color, angle, Vector2.Zero, SpriteEffects.None, 0); 
        }
    }
}