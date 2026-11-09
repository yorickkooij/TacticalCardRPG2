using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework;
using GameManagement;
using UIlibrary;

namespace UI
{
    public class WindowObjectList:WindowObject
    {
        WindowObject[] objects = new WindowObject[0];
        Point[] offsets;
        public WindowObjectList(int Width)
        {
            this.Size = new Rectangle(0, 0, Width, 1);
        }
        public override void Draw(SpriteBatch s, Point Offset)
        {
            base.Draw(s, Offset);
            SetOffsets(Offset);
            for(int i = 0;i<objects.Length;i++)
                if(objects[i]!=null)
                    objects[i].Draw(s, offsets[i]);
        }
        public override void Update(GameTime gameTime)
        {
            foreach (WindowObject obj in objects)
                if(obj!=null)
                    obj.Update(gameTime);
        }
        void SetOffsets(Point Offset)
        {
            offsets = new Point[objects.Length];
            int x = Offset.X+4;
            int y = Offset.Y+4;
            int currentrowheight = 0;

            for(int i = 0;i<objects.Length;i++)
            {
                if(objects[i]==null)continue;
                if(objects[i].Size.Width>Size.Width)//Object needs its own line
                {
                    y += currentrowheight + 4;//new line
                    x = Offset.X+4;

                    currentrowheight = 0;
                    offsets[i]= new Point(x,y);

                    y+= objects[i].Size.Height;//new line
                    continue;
                }
                if (objects[i].Size.Width+(x-Offset.X) > Size.Width)//Object needs more space than available on current line; line break
                {
                    y += currentrowheight + 4;//new line
                    x = Offset.X+4;

                    currentrowheight = objects[i].Size.Height;
                    offsets[i] = new Point(x, y);
                    x +=  objects[i].Size.Width+4;
                    continue;
                }
                offsets[i] = new Point(x, y);
                x += objects[i].Size.Width + 4;
                if (currentrowheight < objects[i].Size.Height) currentrowheight = objects[i].Size.Height;
            }
            Size.Height = y - Offset.Y + currentrowheight + 4;
        }

        public void SetObjects(WindowObject[] objects)
        {
            this.objects = objects;
        }
        public WindowObject[] Objects { get { return objects; } }
    }
}
