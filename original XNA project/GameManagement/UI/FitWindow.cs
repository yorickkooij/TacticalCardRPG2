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
using GameManagement.GameObjects;
using GameManagement;

namespace UI
{
    public class FitWindow : Window
    {
        public FitWindow(WindowSettings settings, Point position, WindowObject[,] objects)
            :base(settings, new Rectangle(position.X,position.Y,1,1), true)
        {
            SetSizeFromNewObjects(objects, position);
        }

        public override void Draw(SpriteBatch s, Point Offset)
        {
            Rectangle r = new Rectangle(Offset.X, Offset.Y, Position.Width, Position.Height);
            if (r != Position)
                Resize(r);
            Draw(s);
        }
        public override void Draw(SpriteBatch s)
        {
            Frame.DrawFrame(s, settings.frame, PositionBox);

            if (!horizontal)
            {
                int ypos = PositionBox.Y + 16;
                int totalheight = objectsHeight();
                if (totalheight > PositionBox.Height)
                    ypos -= (int)((totalheight - (PositionBox.Height - 32)) * slider.GetSliderValue());
                for (int i = 0; i < objects.GetLength(0); i++)//for each row
                {
                    int objectcount = 0;
                    for (int j = 0; j < objects.GetLength(1); j++)//for each object in the current row
                    {
                        if (objects[i, j] != null) objectcount++;
                    }
                    if (objectcount != 0)
                    {
                        int xpos = PositionBox.X + 16;
                        int height = objectRowHeight(i);
                        int width = (PositionBox.Width - 32) / objectcount;
                        for (int j = 0; j < objects.GetLength(1); j++)//for each object in the current row
                        {
                            if (objects[i, j] != null)
                            {
                                int nextxpos = xpos + width;
                                if(settings.outlinecenter)
                                    if (objects[i, j].Size.Width < width)
                                        xpos += (width - objects[i, j].Size.Width) / 2;
                                objects[i, j].Draw(s, new Point(xpos, ypos));
                                xpos = nextxpos;
                            }
                        }
                        ypos += height + 4;
                    }
                }
            }
            else
            {
                int xpos = PositionBox.X + 16;
                int totalwidth = objectsHeight();
                if (totalwidth > PositionBox.Width)
                    xpos -= (int)((totalwidth - (PositionBox.Width - 32)) * slider.GetSliderValue());
                for (int i = 0; i < objects.GetLength(1); i++)//for each row
                {
                    int objectcount = 0;
                    for (int j = 0; j < objects.GetLength(0); j++)//for each object in the current row
                    {
                        if (objects[j, i] != null) objectcount++;
                    }
                    if (objectcount != 0)
                    {
                        int ypos = PositionBox.Y + 16;
                        int width = objectRowHeight(i);
                        int heigth = (PositionBox.Height - 32) / objectcount;
                        for (int j = 0; j < objects.GetLength(0); j++)//for each object in the current row
                        {
                            if (objects[j, i] != null)
                            {
                                int nextypos = ypos + heigth;
                                if(settings.outlinecenter)
                                    if (objects[j, i].Size.Width < width)
                                        ypos += (heigth - objects[j, i].Size.Height) / 2;
                                objects[j, i].Draw(s, new Point(xpos, ypos));
                                ypos = nextypos;
                            }
                        }
                        xpos += width + 4;
                    }
                }
            }
            slider.Draw(s);
            DrawButtons(s);
            //base.Draw(s, new Point(PositionBox.X, PositionBox.Y));
        }
       
    }
}
