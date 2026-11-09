using System;
using GameManagement;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework;

namespace UI
{
    public class Multipicker : WindowObject
    {
        Texture2D[] choices;
        Texture2D hover = GameEnvironment.ResourceManager.getResource<Texture2D>("hover");
        public int activechoice = -1;
        const int spacebetween = 2;

        public Multipicker(Texture2D[] textures)
            : base()
        {
            choices = textures;
            foreach (Texture2D t in textures)
            {
                if (t.Height > Size.Height) Size.Height = t.Height;
                Size.Width += t.Width + spacebetween;
            }
            Size.Width -= spacebetween;
        }
        public override void Draw(SpriteBatch s, Point Offset)
        {
            base.Draw(s, Offset);
            int xoffset = 0;
            for (int i = 0; i < choices.Length; i++)
            {
                Rectangle pos = new Rectangle((int)Offset.X + xoffset, (int)Offset.Y, choices[i].Width, choices[i].Height);
                s.Draw(choices[i],pos,Color.White);
                if (activechoice == i) s.Draw(hover,pos,Color.White);
                xoffset += spacebetween + choices[i].Width;
            }

        }
        public override void Update(GameTime gameTime)
        {
            if (InputHelper.Get.MouseLeftButtonPressed())
            {
                int xoffset = 0;
                Point p = InputHelper.Get.MPosPoint;
                for (int i = 0; i < choices.Length; i++)
                {
                    Rectangle pos = new Rectangle((int)Position.X + xoffset, (int)Position.Y, choices[i].Width, choices[i].Height);
                    if (pos.Contains(p))
                    {
                        if (activechoice == i) activechoice = -1;
                        else activechoice = i;
                        return;
                    }
                    xoffset += spacebetween + choices[i].Width;
                }
            }
        }
    }
}
