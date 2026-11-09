using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework;
using GameManagement;

namespace UI
{
    
    public class FrameSelectionWindow:ImageWindowObject
    {
        public Rectangle rect;
        Point snapsize;
        public bool clicked = false;

        public FrameSelectionWindow(string assetName, Point RectSize, int xSnap = 1, int ySnap = 1)
            : base(assetName)
        {
            this.whenClicked = Click;
            snapsize = new Point(xSnap,ySnap );
            rect = new Rectangle(0, 0, RectSize.X, RectSize.Y);
        }
        public override void Draw(SpriteBatch s, Point Offset)
        {
            base.Draw(s, Offset);
            Frame.DrawRectangle(s, new Rectangle((int)Offset.X + rect.X, (int)Offset.Y + rect.Y, rect.Width, rect.Height), Color.White);
        }
        public override void Update(GameTime gameTime)
        {
            clicked = false;
            base.Update(gameTime);
        }

        public void Click()
        {
            clicked = true;
            InputHelper i = InputHelper.Get;
            Point newPoint = i.MPosPoint;
            newPoint.X -= (int)Offset.X;
            newPoint.Y -= (int)Offset.Y;

            rect.X = newPoint.X;
            rect.Y = newPoint.Y;
            CorrectPlace();
        }
        private void CorrectPlace()
        {
            rect.X -= rect.X % snapsize.X;
            rect.Y -= rect.Y % snapsize.Y;
            if (rect.X < 0)
                rect.X = 0;
            if (rect.Y < 0)
                rect.Y = 0;
            if (rect.X + rect.Width > Size.Width)
                rect.X = Size.Width - rect.Width;
            if (rect.Y+rect.Height > Size.Height)
                rect.Y = Size.Height - rect.Height;
        }
    }
}
