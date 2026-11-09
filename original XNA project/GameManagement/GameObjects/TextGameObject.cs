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

namespace GameManagement.GameObjects
{
    public class TextGameObject:GameObject
    {
        string Text;
        SpriteFont font;
        public Color color;
        Vector2 origin;

        public TextGameObject(string text, SpriteFont font, Color color, float scale)
        :base(text)
        {
            this.Text = text;
            this.font = font;
            this.color = color;
            this.scale = scale;
            origin = font.MeasureString(text)/2;
        }
        public override void Draw(GameTime gameTime, SpriteBatch s)
        {
            //base.Draw(gameTime, s);
            s.DrawString(font, Text, GlobalPosition, color, this.angle,origin,this.scale,SpriteEffects.None,0);
        }
    }
}
