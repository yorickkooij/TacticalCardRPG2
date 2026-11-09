using System;
using GameManagement;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework;

namespace UI
{
    public class ButtonWindowObject : WindowObject
    {
        string text;
        SpriteFont font;
        public bool pressed;
        Texture2D image;

        public ButtonWindowObject(Texture2D texture, SpriteFont font, string text)
            :base()
        {
            this.image = texture;
            this.text = text;
            this.font = font;
            this.Size = new Rectangle(0, 0, texture.Width, texture.Height / 3);
        }
        public ButtonWindowObject(Texture2D texture, SpriteFont font, string text, Action whenclicked)
            : this(texture, font,text)
        {
            this.whenClicked = whenclicked;
        }
        public override void Draw(SpriteBatch s, Point Offset)
        {
            base.Draw(s, Offset);
            Rectangle source = new Rectangle(0, 0, image.Width, image.Height / 3);
            if (Position.Contains(InputHelper.Get.MPosPoint))
            {
                source.Y += source.Height;
                if (InputHelper.Get.MouseLeftButtonDown())
                    source.Y += source.Height;
            }
            s.Draw(image, Position, source, Color.White);
            s.DrawString(font, text, new Vector2(Position.X + (Size.Width - font.MeasureString(text).X) / 2, Position.Y + 4), Color.Black);

        }
        public override void Update(GameTime gameTime)
        {
            base.Update(gameTime);
            pressed = false;
            if (Position.Contains(InputHelper.Get.MPosPoint))
            {
                if (InputHelper.Get.MouseLeftButtonPressed())
                    pressed = true;
            }
        }
    }
}
