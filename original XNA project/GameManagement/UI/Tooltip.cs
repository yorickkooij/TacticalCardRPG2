using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework;
using GameManagement;
using UIlibrary;
using UI;
using GameManagement.GameObjects;

namespace GameManagement.UI
{
    public class Tooltip: GameObject
    {
        public bool deleteTip;
        WindowObjectTable objects;
        Point Size;
        Rectangle tipLoc;
        public Tooltip(WindowObjectTable objects, Rectangle tipLocation)
            :base("tooltip")
        {
            Size = new Point(objects.Size.Width, objects.Size.Height);
            this.objects = objects;
            tipLoc = tipLocation;
            GameState.Current.tip = this;
        }
        public override void Draw(GameTime gameTime, SpriteBatch s)
        {
            base.Draw(gameTime, s);
            Point Position = InputHelper.Get.MPosPoint;
            Rectangle framepos = new Rectangle(Position.X - Size.X - 32, Position.Y - Size.Y - 32, Size.X + 32, Size.Y + 32);
            if (framepos.X < 0) framepos.X = 0;
            if (framepos.Y < 0) framepos.Y = 0;
            Frame.DrawFrame(s, Settings.tooltip, framepos);
            objects.Draw(s, new Point(framepos.X + 16, framepos.Y + 16));
        }
        public override void Update(GameTime gameTime)
        {
            base.Update(gameTime);
            if (!tipLoc.Contains(InputHelper.Get.MPosPoint))
                deleteTip = true;
        }
        
    }
}
