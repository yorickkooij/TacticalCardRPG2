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
    public class Slider
    {
        Texture2D slider;
        Rectangle Place;
        Rectangle Handle;
        bool dragging;
        int dragoffset;
        bool active;
        bool Horizontal;

        public Slider(Texture2D tex, bool horizontal = true)
        {
            Horizontal = horizontal;
            slider = tex;
        }
        public void Resize(Rectangle position,float slidersize = .5f, bool Horizontal = true)
        {
            if (Place == position) return;
            if (Place.Width == position.Width && Place.Height == position.Height)
            {
                Handle.X += position.X - Place.X;
                Handle.Y += position.Y - Place.Y;
                Place = position;
                return;
            }
            Place = position;
            Handle = position;
            SetSliderSize(slidersize);
        }

        public void HandleInput(InputHelper i)
        {
            if (!active)
                return;
            if (i.MouseLeftButtonPressed())
            {
                if (Handle.Contains(i.MPosPoint))
                {
                    dragging = true;
                    if (Horizontal)
                        dragoffset = i.MPosPoint.X - Handle.X;
                    else
                        dragoffset = i.MPosPoint.Y - Handle.Y;
                }
            }
            if (i.MouseLeftButtonReleased() && dragging)
            {
                dragging = false;
            }
            if (i.MouseLeftButtonDown() && dragging)
            {
                if (Horizontal)
                {
                    int minx = Place.X;
                    int maxx = Place.X + Place.Width - Handle.Width;
                    Handle.X = (int)MathHelper.Clamp(i.MPosPoint.X - dragoffset, minx, maxx);
                }
                else
                {
                    int miny = Place.Y;
                    int maxy = Place.Y + Place.Height - Handle.Height;
                    Handle.Y = (int)MathHelper.Clamp(i.MPosPoint.Y - dragoffset, miny, maxy);
                }
            }
        }
        Rectangle RotateBack(Rectangle place)
        {
            Rectangle result = place;

            result.X += place.Width;
            result.Width = place.Height;
            result.Height = place.Width;

            return result;
        }
        public void Draw(SpriteBatch s)
        {
            if (!active)
                return;
            int tilewidth = slider.Height / 2;

            if ((Horizontal && Place.Width / Place.Height < 3) || (!Horizontal && Place.Height / Place.Width < 3))//handle is too small for separate drawing
            {
                Rectangle src = new Rectangle(0, 0, tilewidth * 3, tilewidth);
                Rectangle dst = Place;
                if (!Horizontal)
                {

                }
                s.Draw(slider,(Horizontal ? Place : RotateBack(Place)), src, Color.White, (Horizontal ? 0 : (float)(Math.PI / 2)), Vector2.Zero, SpriteEffects.None, 1);
                src.Y += tilewidth;
                s.Draw(slider, (Horizontal ? Handle : RotateBack(Handle)), src, Color.White, (Horizontal ? 0 : (float)(Math.PI / 2)), Vector2.Zero, SpriteEffects.None, 1);
                return;
            }

            Rectangle source = new Rectangle(0, 0, tilewidth, tilewidth);
            //the background
            int squaresize = Horizontal ? Place.Height : Place.Width;
            Rectangle dest = new Rectangle(Place.X, Place.Y, squaresize, squaresize);
            s.Draw(slider, (Horizontal ? dest : RotateBack(dest)), source, Color.White, (Horizontal ? 0 : (float)(Math.PI / 2)), Vector2.Zero, SpriteEffects.None, 1);

            source.X += tilewidth;
            if (Horizontal)
            {
                dest.X += squaresize;
                dest.Width = Place.Width - squaresize * 2;
                s.Draw(slider, dest, source, Color.White, (Horizontal ? 0 : (float)(Math.PI / 2)), Vector2.Zero, SpriteEffects.None, 1);
            }
            else
            {
                dest.Height = Place.Height - squaresize * 2;
                dest.Y += squaresize;
                s.Draw(slider, RotateBack(dest), source, Color.White, (float)(Math.PI / 2), Vector2.Zero, SpriteEffects.None, 1);
            }
            source.X += tilewidth;
            if (Horizontal)
            {
                dest.X += dest.Width;
                dest.Width = squaresize;
            }
            else
            {
                dest.Y += dest.Height;
                dest.Height = squaresize;
            }
            s.Draw(slider, (Horizontal ? dest : RotateBack(dest)), source, Color.White, (Horizontal ? 0 : (float)(Math.PI / 2)), Vector2.Zero, SpriteEffects.None, 1);

            //the handle
            dest = new Rectangle(Handle.X, Handle.Y, squaresize, squaresize);
            source = new Rectangle(0, tilewidth, tilewidth, tilewidth);
            s.Draw(slider, (Horizontal ? dest : RotateBack(dest)), source, Color.White, (Horizontal ? 0 : (float)(Math.PI / 2)), Vector2.Zero, SpriteEffects.None, 1);

            source.X += tilewidth;
            if (Horizontal)
            {
                dest.X += squaresize;
                dest.Width = Handle.Width - squaresize * 2;
                s.Draw(slider, dest, source, Color.White, (Horizontal ? 0 : (float)(Math.PI / 2)), Vector2.Zero, SpriteEffects.None, 1);
            }
            else
            {
                dest.Height = Handle.Height - squaresize * 2;
                dest.Y += squaresize;
                s.Draw(slider, RotateBack(dest), source, Color.White, (float)(Math.PI / 2), Vector2.Zero, SpriteEffects.None, 1);
            }

            source.X += tilewidth;
            if (Horizontal)
            {
                dest.X += dest.Width;
                dest.Width = squaresize;
            }
            else
            {
                dest.Y += dest.Height;
                dest.Height = squaresize;
            }
            s.Draw(slider, (Horizontal ? dest : RotateBack(dest)), source, Color.White, (Horizontal ? 0 : (float)(Math.PI / 2)), Vector2.Zero, SpriteEffects.None, 1);
        }
        float percentage;
        public void SetSliderSize(float percentage)
        {
            if (percentage >= 1 || percentage <= 0)
            {
                active = false;
            }
            else
            {
                this.percentage = percentage;
                float current = MathHelper.Clamp(GetSliderValue(), 0, 1);
                active = true;
                if (Horizontal)
                {
                    int newsize = (int)(Place.Width * percentage);
                    Handle.Width = Math.Max(8,newsize);
                    Handle.X = Place.X + (int)((Place.Width - Handle.Width) * current);
                }
                else
                {
                    int newsize = (int)(Place.Height * percentage);
                    Handle.Height = Math.Max(8, newsize);
                    Handle.Y = Place.Y+(int)((Place.Height - Handle.Height) * current);
                }
            }
        }
        public float GetSliderValue()
        {
            if (Horizontal)
                return MathHelper.Clamp((float)(Handle.X - Place.X) / (Place.Width - Handle.Width),0,1);
            else
                return MathHelper.Clamp((float)(Handle.Y - Place.Y) / (Place.Height - Handle.Height),0,1);
        }
        public void Scroll(int amount)
        {
            amount = (int)(percentage * amount);
            if (Horizontal)
            {
                int minx = Place.X;
                int maxx = Place.X + Place.Width - Handle.Width;
                Handle.X = (int)MathHelper.Clamp(Handle.X+amount, minx, maxx);
            }
            else
            {
                int miny = Place.Y;
                int maxy = Place.Y + Place.Height - Handle.Height;
                Handle.Y = (int)MathHelper.Clamp(Handle.Y +amount, miny, maxy);
            }
        }
    }
}
