using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using GameManagement;

namespace UI
{
    public static class Frame
    {
        public static void DrawFrame(SpriteBatch s,Texture2D Border, Rectangle Position, int zoom = 1)
        {
            if (Border.Width != Border.Height || Border.Width % 3 != 0)
                throw new Exception("Incorrect Border Image size Exception!");

            int framesize = Border.Width / 3;

            Rectangle source = new Rectangle(0, 0, framesize, framesize);

            Rectangle lefttopcorner = new Rectangle(Position.X, Position.Y, framesize * zoom, framesize * zoom);
            Rectangle righttopcorner = new Rectangle(Position.X + Position.Width - framesize * zoom, Position.Y, framesize * zoom, framesize * zoom);
            Rectangle leftbottomcorner = new Rectangle(Position.X, Position.Y + Position.Height - framesize * zoom, framesize * zoom, framesize * zoom);
            Rectangle rightbottomcorner = new Rectangle(Position.X + Position.Width - framesize * zoom, Position.Y + Position.Height - framesize * zoom, framesize * zoom, framesize * zoom);

            s.Draw(Border, lefttopcorner, source, Color.White);
            source.X = framesize * 2;
            s.Draw(Border, righttopcorner, source, Color.White);
            source.Y = framesize * 2;
            s.Draw(Border, rightbottomcorner, source, Color.White);
            source.X = 0;
            s.Draw(Border, leftbottomcorner, source, Color.White);

            Rectangle leftside = new Rectangle(lefttopcorner.Left, lefttopcorner.Bottom, leftbottomcorner.Right - lefttopcorner.Left, leftbottomcorner.Top - lefttopcorner.Bottom);
            Rectangle rightside = new Rectangle(righttopcorner.Left, righttopcorner.Bottom, rightbottomcorner.Right - righttopcorner.Left, rightbottomcorner.Top - righttopcorner.Bottom);
            Rectangle topside = new Rectangle(lefttopcorner.Right, lefttopcorner.Top, righttopcorner.Left - lefttopcorner.Right, righttopcorner.Bottom - lefttopcorner.Top);
            Rectangle bottomside = new Rectangle(leftbottomcorner.Right, leftbottomcorner.Top, rightbottomcorner.Left - leftbottomcorner.Right, rightbottomcorner.Bottom - leftbottomcorner.Top);
            Rectangle middle = new Rectangle(lefttopcorner.Right, lefttopcorner.Bottom, rightbottomcorner.Left - lefttopcorner.Right, rightbottomcorner.Top - lefttopcorner.Bottom);

            source.Y = framesize;
            Border.FillRectangle(s, source, leftside);

            source.X = framesize * 2;
            Border.FillRectangle(s, source, rightside);

            source.X = framesize;
            source.Y = 0;
            Border.FillRectangle(s, source, topside);

            source.Y = framesize * 2;
            Border.FillRectangle(s, source, bottomside);

            source.Y = framesize;
            Border.FillRectangle(s, source, middle);
        }
        public static void FillRectangle(this Texture2D tex, SpriteBatch s, Rectangle? Source, Rectangle Destination)
        {
            if (Source == null)
                Source = tex.Bounds;
            Rectangle source = Source.Value;
            int xTimes = (int)Math.Ceiling((float)Destination.Width / source.Width);
            int yTimes = (int)Math.Ceiling((float)Destination.Height / source.Height);
            for(int i = 0;i<xTimes;i++)
                for (int j = 0; j < yTimes; j++)
                {
                    Rectangle realPos = new Rectangle(Destination.X + source.Width * i, Destination.Y + source.Height * j, source.Width, source.Height);
                    if(realPos.Right>Destination.Right)
                        realPos.Width-=(realPos.Right-Destination.Right);
                    if(realPos.Bottom>Destination.Bottom)
                        realPos.Height-=(realPos.Bottom-Destination.Bottom);

                    Rectangle realSource = realPos;
                    realSource.X = source.X; realSource.Y = source.Y;

                    s.Draw(tex, realPos, realSource, Color.White);
                }
        }
        public static void DrawLine(SpriteBatch s, Point start, Point end, Color c)
        {
            if (start.X > end.X)
            {
                Point saved = start;
                start = end;
                end = saved;
            }
            float elevation = (float)(end.Y - start.Y) / (end.X - start.X);
            if (start.Y == end.Y)
                straightHorizontalLine(s, start.X, end.X, start.Y, c);
            else if (start.X == end.X)
                straightVerticalLine(s, start.Y, end.Y, start.X, c);
            else for (int x = start.X; x <= end.X; x++)
            {
                int y = start.Y + (int)(elevation * (x - start.X));
                s.Draw(Settings.pixel, new Vector2(x, y), c);
            }
        }
        public static void DrawRectangle(SpriteBatch s, Rectangle rect, Color c)
        {
            Point lefttop = new Point(rect.Left, rect.Top);
            Point righttop = new Point(rect.Right-1, rect.Top);
            Point leftbottom = new Point(rect.Left, rect.Bottom-1);
            Point rightbottom = new Point(rect.Right-1, rect.Bottom-1);
            DrawLine(s, leftbottom, lefttop, c);
            DrawLine(s, righttop, lefttop, c);
            DrawLine(s, righttop, rightbottom, c);
            DrawLine(s, leftbottom, rightbottom, c);
        }
        public static void DrawFilledRectangle(SpriteBatch s, Rectangle rect, Color c)
        {
            s.Draw(Settings.pixel, rect, c);
        }
        static void straightHorizontalLine(SpriteBatch s, int startx, int endx, int y, Color c)
        {
            if (startx > endx)
            {
                int saved = startx;
                startx = endx;
                endx = saved;
            }
            Rectangle r = new Rectangle(startx, y, endx - startx, 1);
            s.Draw(Settings.pixel, r, c);
        }
        static void straightVerticalLine(SpriteBatch s, int starty, int endy, int x, Color c)
        {
            if (starty > endy)
            {
                int saved = starty;
                starty = endy;
                endy = saved;
            }
            Rectangle r = new Rectangle(x, starty, 1, endy - starty);
            s.Draw(Settings.pixel, r, c);
        }
    }
}
