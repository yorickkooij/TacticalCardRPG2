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
    public class WindowSettings
    {
        public bool
            draggable,
            hasButtons,
            outlinecenter = false;
        public bool
            maximized,
            minimized,
            closed;
        public Texture2D
            frame,
            buttons,
            slider;

        public WindowSettings(Texture2D frame, Texture2D buttons, Texture2D slider, bool draggable = true, bool hasButtons = true)
        {
            this.frame = frame;
            this.buttons = buttons;
            this.slider = slider;
            this.draggable = draggable;
            this.hasButtons = hasButtons;
        }
    }
    public class Window : WindowObject
    {
        public WindowSettings settings;

        protected bool dragging;
        public bool interacted;//means the board wont be interacted with this update, because of one of its objects

        public Rectangle PositionBox;
        protected Rectangle oldPosition;
        protected Point DragOffset;

        protected WindowObject[,] objects = new WindowObject[0, 0];

        public int framesize;
        protected bool horizontal;

        protected Slider slider;

        public Window(WindowSettings settings, Rectangle position,bool horizontal = false)
        {
            this.settings = settings;
            this.horizontal = horizontal;
            PositionBox = position;
            framesize = settings.frame.Width/3;
            slider = new Slider(settings.slider,horizontal);
            Resize(position);
        }
        public void SetSizeFromNewObjects(WindowObject[,] objects, Point location)
        {
            WindowObjectTable t = new WindowObjectTable(objects);
            Rectangle r = t.Size;
            r.X = location.X; r.Y = location.Y; r.Width += 32; r.Height += 32;
            PositionBox = r;
            SetObjects(new WindowObject[,] { { t } });
        }
        public override void Draw(SpriteBatch s, Point Offset)
        {
            Rectangle r = new Rectangle(Offset.X, Offset.Y, Position.Width, Position.Height);
            if (r != Position)
                Resize(r);
            Draw(s);
        }
        public virtual void Draw(SpriteBatch s)
        {
            Frame.DrawFrame(s, settings.frame, PositionBox);

            SpritebatchScissor.ScissorRect(s, ScissorRect());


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
            s.ScissorRect();

            slider.Draw(s);
            DrawButtons(s);
            base.Draw(s, new Point(PositionBox.X, PositionBox.Y));
        }

        protected void DrawButtons(SpriteBatch s)
        {
            if (settings.hasButtons)
            {
                Rectangle destination = new Rectangle(PositionBox.Right - 21, PositionBox.Top, 20, 20);
                Rectangle source = new Rectangle(0, 0, 10, 10);
                for (int i = 0; i < 3; i++)
                {
                    if (InputHelper.Get.MouseLeftButtonDown() && destination.Contains(InputHelper.Get.MPosPoint))
                        source.Y = 10;
                    else
                        source.Y = 0;
                    s.Draw(settings.buttons, destination, source, Color.White);
                    destination.X -= 22;
                    source.X += 10;
                }
            }
        }

        public override void Update(GameTime gameTime)
        {
            interacted = false;
            ResetSliderSize();
            Rectangle old = PositionBox;

            base.Update(gameTime);
            if (PositionBox.Contains(InputHelper.Get.MPosPoint))
                interacted = true;

            //the buttons
            if (settings.hasButtons)
            {
                Rectangle destination = new Rectangle(PositionBox.Right - 21, PositionBox.Top, 20, 20);
                for (int i = 0; i < 3; i++)
                {
                    if (InputHelper.Get.MouseLeftButtonReleased() && destination.Contains(InputHelper.Get.MPosPoint))
                    {
                        buttonClick(i);
                    }
                    destination.X -= 22;
                    if (InputHelper.Get.MouseLeftButtonDown() && destination.Contains(InputHelper.Get.MPosPoint))
                        return; // no dragging when pressing buttons.
                }
            }
            if (InputHelper.Get.MouseLeftButtonPressed() && TopBarContains(InputHelper.Get.MPosPoint))
            {
                if (settings.maximized || !settings.draggable) return;
                interacted = true;
                dragging = true;
                DragOffset = new Point(InputHelper.Get.MPosPoint.X - PositionBox.X, InputHelper.Get.MPosPoint.Y - PositionBox.Y);
                return;
            }
            if (InputHelper.Get.MouseLeftButtonDown() && dragging)
            {
                interacted = true;
                PositionBox.X = InputHelper.Get.MPosPoint.X - DragOffset.X;
                PositionBox.Y = InputHelper.Get.MPosPoint.Y - DragOffset.Y;
            }
            if (InputHelper.Get.MouseLeftButtonReleased())
                dragging = false;
            if (interacted && InputHelper.Get.MouseScroll() != 0)
                Scroll(InputHelper.Get.MouseScroll());
            if (PositionBox != old)
                Resize(PositionBox);
            slider.HandleInput(InputHelper.Get);

            if (objects != null)
                foreach (WindowObject obj in objects)
                    if (obj != null)
                        obj.Update(gameTime);
        }

        public virtual void Resize(Rectangle pos)
        {
            PositionBox = pos;
            Rectangle sliderRect;
            if (!horizontal)
                sliderRect = new Rectangle(pos.X + pos.Width - 16, pos.Y + (settings.hasButtons ? 20 : 0), 16, pos.Height - (settings.hasButtons ? 20 : 0));
            else
                sliderRect = new Rectangle(pos.X, pos.Y + pos.Height - 16, pos.Width, 16);
            slider.Resize(sliderRect, (float)PositionBox.Height / objectsHeight());
            Size = new Rectangle(0, 0, pos.Width, pos.Height);
        }
        public Vector2 Location
        {
            get { return new Vector2(PositionBox.X, PositionBox.Y); }
            set { Resize(new Rectangle((int)value.X, (int)value.Y, PositionBox.Width, PositionBox.Height)); }
        }
        protected void ResetSliderSize()
        {
            float percentage = 1;
            if (!horizontal)
                percentage = (float)PositionBox.Height / objectsHeight();
            else
                percentage = (float)PositionBox.Width / objectsHeight();
            slider.SetSliderSize(percentage);
        }

        protected int objectsHeight()
        {
            int size = 0;
            if(!horizontal)
                for (int i = 0; i < objects.GetLength(0); i++)
                {
                    size += objectRowHeight(i) + 4;
                }
            else
                for (int i = 0; i < objects.GetLength(1); i++)
                {
                    size += objectRowHeight(i) + 4;
                }
            return size;
        }
        protected int objectRowHeight(int row)
        {
            int size = 0;
            if (!horizontal)
                for (int i = 0; i < objects.GetLength(1); i++)
                {
                    if (objects[row, i] != null)
                        if (objects[row, i].Size.Height > size)
                            size = objects[row, i].Size.Height;
                }
            else
                for (int i = 0; i < objects.GetLength(0); i++)
                {
                    if (objects[i,row] != null)
                        if (objects[i,row].Size.Width > size)
                            size = objects[i,row].Size.Width;
                }
            return size;
        }

        public bool Contains(Point p)
        {
            return PositionBox.Contains(p);
        }

        public Action whenClosed;
        private void buttonClick(int button)
        {
            switch (button)
            {
                //X
                case (0): settings.closed = true; if (whenClosed != null) whenClosed(); break;

                case (1):
                    {

                        if (!settings.maximized) { if (!settings.minimized)oldPosition = PositionBox; PositionBox = new Rectangle(0, 0, GameEnvironment.Resolution.X, GameEnvironment.Resolution.Y); }
                        else PositionBox = oldPosition;
                        settings.maximized = !settings.maximized;
                        settings.minimized = false;
                        break;
                    }
                case (2):
                    {
                        if (!settings.minimized) { if (!settings.maximized)oldPosition = PositionBox; PositionBox.Height = this.framesize * 2; }
                        else
                        {
                            if (GameEnvironment.Resolution.X!= PositionBox.Width) { PositionBox.Width = oldPosition.Width; PositionBox.Height = oldPosition.Height; }
                            else
                            {
                                settings.minimized = false;
                                PositionBox = new Rectangle(0, 0, GameEnvironment.Resolution.X, GameEnvironment.Resolution.Y);
                                settings.maximized = true;
                                return;
                            }
                        }
                        settings.minimized = !settings.minimized;
                        settings.maximized = false;
                        break;
                    }
            }
        }
        private void Scroll(int amount)
        {
            slider.Scroll(-amount/3);
        }
        protected Rectangle ScissorRect()
        {
            int x = (int)MathHelper.Clamp(PositionBox.X+10, 0, GameEnvironment.Resolution.X);
            int y = (int)MathHelper.Clamp(PositionBox.Y + 16, 0, GameEnvironment.Resolution.Y);
            int width = (int)MathHelper.Clamp(PositionBox.Width - (x - PositionBox.X + 10), 0, GameEnvironment.Resolution.X - x);
            int height = (int)MathHelper.Clamp(PositionBox.Height - 8 - (y - PositionBox.Y), 0, GameEnvironment.Resolution.Y - y);
            return new Rectangle(x, y, width, height);
        }

        public void SetObjects(WindowObject[,] objects)
        {
            this.objects = objects;
            Resize(PositionBox);
        }
        public void SetObjects(WindowObjectTable table)
        {
            this.objects = new WindowObject[,] { { table } };
            Resize(PositionBox);
        }
        public Rectangle InnerPosition()
        {
            Rectangle r = PositionBox;
            r.X += framesize;
            r.Y += framesize;
            r.Width -= 2 * framesize;
            r.Height -= 2 * framesize;
            return r;
        }
        public bool InnerContains(Point p)
        {
            return ScissorRect().Contains(p);
        }

        public bool BorderContains(Point p)
        {
            return PositionBox.Contains(p) && !InnerContains(p);
        }

        public bool TopBarContains(Point p)
        {
            Rectangle top = PositionBox;
            top.Height = 16;
            return top.Contains(p);
        }

        public int Top
        {
            get { return PositionBox.Top; }
        }
        public int Bottom
        {
            get { return PositionBox.Bottom; }
        }
        public int Left
        {
            get { return PositionBox.Left; }
        }
        public int Right
        {
            get { return PositionBox.Right; }
        }
        public int Width
        {
            get { return PositionBox.Width; }
            set { PositionBox.Width = value; }
        }
        public int Height
        {
            get { return PositionBox.Height; }
            set { PositionBox.Height = value; }
        }
        public int X
        {
            get { return PositionBox.X; }
            set { PositionBox.X = value; }
        }
        public int Y
        {
            get { return PositionBox.Y; }
            set { PositionBox.Y = value; }
        }

    }
}
