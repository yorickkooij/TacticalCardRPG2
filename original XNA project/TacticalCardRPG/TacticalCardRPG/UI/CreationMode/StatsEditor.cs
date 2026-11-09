using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Content;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework.Input;
using GameManagement;
using TacticalCardRPG.Cards;
using GameManagement.UI;
using GameManagement.GameObjects;
using TacticalCardRPG.CardManagement;
using UI;

namespace TacticalCardRPG.UI.CreationMode
{
    class StatsEditor:WindowObject
    {
        public int[,] stats = new int[4, 3] { { 1, 1, 1 }, { 2, 3, 3 }, { 2, 6, 4 }, { 3, 8, 6 } };
        const int maxstat = 15;
        Point? draggedStat;
        Texture2D blue, red, green, black, bluedot, reddot, greendot;
        SpriteFont font;

        public StatsEditor()
        {
            blue = GameEnvironment.ResourceManager.getResource<Texture2D>("StatsEditor/blue");
            red= GameEnvironment.ResourceManager.getResource<Texture2D>("StatsEditor/red");
            green = GameEnvironment.ResourceManager.getResource<Texture2D>("StatsEditor/green");
            black = GameEnvironment.ResourceManager.getResource<Texture2D>("StatsEditor/black");
            bluedot = GameEnvironment.ResourceManager.getResource<Texture2D>("StatsEditor/bluedot");
            reddot = GameEnvironment.ResourceManager.getResource<Texture2D>("StatsEditor/reddot");
            greendot = GameEnvironment.ResourceManager.getResource<Texture2D>("StatsEditor/greendot");
            font = GameEnvironment.ResourceManager.getResource<SpriteFont>("cardfont1");
        }
        public override void  Draw(SpriteBatch s, Point Offset)
        {
            DrawGrid(s, Position, maxstat, black);
            DrawStat(s, 0, blue, bluedot);
            DrawStat(s, 1, red, reddot);
            DrawStat(s, 2, green, greendot);
            if (draggedStat != null)
            {
                int value = stats[draggedStat.Value.X, draggedStat.Value.Y];
                Point p = statPos(draggedStat.Value.X, draggedStat.Value.Y);
                s.DrawString(font,value.ToString(),new Vector2(p.X+8,p.Y-16),Color.Black);
            }
            //level indicators
            int xperlevel = (Position.Width - 24) / (stats.GetLength(0) - 1);
            for (int i = 0; i < stats.GetLength(0); i++)
            {
                s.DrawString(font, ""+i, new Vector2(Position.X+ 12 + i * xperlevel, Position.Bottom), Color.Black);
            }
        }
        public override void Update(GameTime gameTime)
        {
            base.Update(gameTime);
            InputHelper i = InputHelper.Get;
            if (i.MouseLeftButtonPressed())
            {
                draggedStat = DragStat(i.MPosPoint);
            }
            if (i.MouseLeftButtonDown())
                if (draggedStat != null)
                    stats[draggedStat.Value.X, draggedStat.Value.Y] = mouseYtostat(i.MPosPoint.Y);
            if (i.MouseLeftButtonReleased())
                draggedStat = null;

        }
        Point statPos(int x, int y)
        {
            int xperlevel = (Position.Width - 24) / (stats.GetLength(0)-1);
            int yperlevel = Position.Height / maxstat;

            int stat = stats[x, y];
            int yoffset = 6 * y - 6;

            return new Point(Position.X + x * xperlevel+12, Position.Bottom - (stat * yperlevel+yoffset));
        }
        int mouseYtostat(int y)
        {
            y = y - Position.Y;
            int yperlevel = Position.Height/maxstat;
            return (int)MathHelper.Clamp(maxstat -(y / yperlevel), 0, maxstat);
        }
        Point? DragStat(Point p)
        {
            int xperlevel = (Position.Width - 8) / stats.GetLength(1);
            for(int i = 0;i<stats.GetLength(0);i++)
                for (int j = 0; j < stats.GetLength(1); j++)
                {
                    Point loc = statPos(i, j);
                    Rectangle r = new Rectangle(loc.X - 4, loc.Y - 4, 8, 8);
                    if (r.Contains(p))
                        return new Point(i, j);
                }
            return null;
        }
        void DrawStat(SpriteBatch s, int column, Texture2D color, Texture2D dot)
        {
            int xperlevel = (Position.Width - 8) / stats.GetLength(1);
            Point previous;
            Point current = statPos(0, column);
            s.Draw(dot, new Vector2(current.X - 4, current.Y - 4), Color.White);
            for (int i = 1; i < stats.GetLength(0); i++)
            {
                previous = current;
                current = statPos(i, column);
                DrawLine(s, previous, current, color);
                s.Draw(dot, new Vector2(current.X - 4, current.Y - 4), Color.White);
            }
        }
        int yCoordinate(int stat)
        {
            int y = (int)((float)(Position.Height / maxstat) * stat);
            return y;
        }

        int MaxIncolumn(int[,] stats, int column)
        {
            int max = stats[column,0];
            for (int i = 1; i < stats.GetLength(1); i++)
                if (stats[column, i] > max)
                    max = stats[column, i];
            return max;

        }

        void DrawGrid(SpriteBatch s, Rectangle place, int lines, Texture2D pixel)
        {
            int left = Position.Left+12;
            int right = Position.Right-12;
            int top = Position.Top;
            int bottom = Position.Bottom;
            int betweenlines = Position.Height / lines;

            straightVerticalLine(s, top, bottom, left, black);
            straightVerticalLine(s, top, bottom, right, black);
            for (int i = top; i <= bottom; i += betweenlines)
                straightHorizontalLine(s, left, right, i, black);
        }
        void DrawLine(SpriteBatch s, int startx, int starty, int endx, int endy, Texture2D pixel)
        {
            DrawLine(s, new Point(startx, starty), new Point(endx, endy), pixel);
        }
        void DrawLine(SpriteBatch s, Point start, Point end, Texture2D pixel)
        {
            if (start.X > end.X)
            {
                Point saved = start;
                start = end;
                end = saved;
            }
            float elevation = (float)(end.Y - start.Y)/(end.X - start.X);
            for (int x = start.X; x <= end.X; x++)
            {
                int y = start.Y + (int)(elevation * (x - start.X));
                s.Draw(pixel, new Vector2(x, y), Color.White);
            }
        }
        void straightHorizontalLine(SpriteBatch s, int startx, int endx, int y, Texture2D pixel)
        {
            if (startx > endx)
            {
                int saved = startx;
                startx = endx;
                endx = saved;
            }
            Rectangle r = new Rectangle(startx, y, endx - startx, 1);
            s.Draw(pixel, r, Color.White);
        }
        void straightVerticalLine(SpriteBatch s, int starty, int endy, int x, Texture2D pixel)
        {
            if (starty > endy)
            {
                int saved = starty;
                starty = endy;
                endy = saved;
            }
            Rectangle r = new Rectangle(x, starty, 1, endy - starty);
            s.Draw(pixel, r, Color.White);
        }
    }
}
