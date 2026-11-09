using System;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using GameManagement.GameObjects;
using GameManagement;

namespace UI
{
    interface ImplementsDropDownMenu
    {
        void DropDownChoice(string s);
    }
    public class DropDownMenu:WindowObject
    {
        string[] choices;
        Texture2D tex;
        SpriteFont font;
        bool active;
        int activeChoice;

        public DropDownMenu(string[] choices)
        {
            this.choices = choices;
            tex = Settings.buttonhighlights;
            font = Settings.textfont;

            int maxwidth = 0;
            foreach (string text in choices)
            {
                if (font.MeasureString(text).X > maxwidth)
                    maxwidth = (int)Math.Ceiling(font.MeasureString(text).X);
            }
            this.Size = new Rectangle(0, 0, maxwidth, (int)Math.Ceiling(font.MeasureString(choices[0]).Y));
        }
        public override void Draw(SpriteBatch s, Point Offset)
        {
            this.Offset = new Vector2(Offset.X, Offset.Y);

            if (active)
            {
                int x = Position.X;
                int y = Position.Y;
                Rectangle choice = new Rectangle(x, y, Position.Width, 32);
                for (int i = 0; i < choices.Length; i++)
                {
                    Rectangle source = new Rectangle(0, 0, 1, 1);
                    if (choice.Contains(InputHelper.Get.MPosPoint))
                    {
                        source.Y++;
                        if (InputHelper.Get.MouseLeftButtonDown())
                            source.Y++;
                    }
                    s.Draw(tex, choice, source, Color.White);
                    s.DrawString(font, choices[i], new Vector2(choice.X, choice.Y+4), Color.Black);
                    choice.Y += 32;
                }
            }
            else
            {
                int x = (int)this.Offset.X;
                int y = (int)this.Offset.Y;
                Rectangle choice = new Rectangle(x, y, Size.Width, 32);
                Rectangle source = new Rectangle(0, 0, 1, 1);
                s.Draw(tex, choice, source, Color.White);
                s.DrawString(font, choices[activeChoice], new Vector2(choice.X, choice.Y+4), Color.Black);
            }

        }
        public override void Update(GameTime gameTime)
        {
            if (InputHelper.Get.MouseLeftButtonPressed())
            {
                if (active)
                {
                    int x = (int)this.Offset.X;
                    int y = (int)this.Offset.Y;
                    Rectangle choice = new Rectangle(x, y, Size.Width, 32);
                    for (int i = 0; i < choices.Length; i++)
                    {
                        if (choice.Contains(InputHelper.Get.MPosPoint))
                        {
                            activeChoice = i;
                            active = false;
                            return;
                        }
                        choice.Y += 32;
                    }
                }
                else
                {
                    int x = (int)this.Offset.X;
                    int y = (int)this.Offset.Y;
                    Rectangle choice = new Rectangle(x, y, Size.Width, 32);
                    if (choice.Contains(InputHelper.Get.MPosPoint))
                    {
                        active = true;
                        return;
                    }
                }
            }
            if (active) Size.Height = choices.Length * 32;
            else Size.Height = 32;
        }
        public string Choice
        {
            get { return choices[activeChoice]; }
            set { for (int i = 0; i < choices.Length; i++)if (choices[i] == value)activeChoice = i; }
        }
    }
    public class PlusMinus : WindowObject
    {
        int value = 0;
        Texture2D plus,minus;
        SpriteFont font;

        public PlusMinus(int width)
        {
            Size = new Rectangle(0, 0, width, width / 3);
            plus = GameEnvironment.ResourceManager.getResource<Texture2D>("symbol_plus");
            minus = GameEnvironment.ResourceManager.getResource<Texture2D>("symbol_minus");
            font = GameEnvironment.ResourceManager.getResource<SpriteFont>("cardfont1");
        }

        public override void Draw(SpriteBatch s,Point Offset)
        {
            base.Draw(s, Offset);
            int x = (int)this.Offset.X;
            int y = (int)this.Offset.Y;
            Rectangle box = new Rectangle(x, y, 32, 32);
            s.Draw(minus, new Vector2(box.X,box.Y), Color.White);
            box.X += 32;
            s.DrawString(font, value.ToString(), new Vector2(box.X+10, box.Y + 8), Color.Black);
            box.X += 32;
            s.Draw(plus, new Vector2(box.X, box.Y), Color.White);
        }
        public override void Update(GameTime gameTime)
        {
            if (InputHelper.Get.MouseLeftButtonPressed())
            {
                int x = (int)this.Offset.X;
                int y = (int)this.Offset.Y;
                Rectangle box = new Rectangle(x, y, 32, 32);
                if (box.Contains(InputHelper.Get.MPosPoint))
                {
                    value--;
                }
                box.X += 64;
                if (box.Contains(InputHelper.Get.MPosPoint))
                {
                    value++;
                }
            }
        }

        public int Value
        {
            get { return value; }
            set { this.value = value; }
        }
    }
}
