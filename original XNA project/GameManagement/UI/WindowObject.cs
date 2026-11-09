using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework;
using GameManagement;
using UIlibrary;
using GameManagement.GameObjects;

namespace UI
{
    public class WindowObject
    {
        public Rectangle Size;
        public Vector2 Offset;
        public Action whenClicked;

        public virtual void Draw(SpriteBatch s, Point Offset)
        {
            Position = new Rectangle(Offset.X, Offset.Y, Position.Width, Position.Height);
            this.Offset = new Vector2(Offset.X, Offset.Y);
            if (GameEnvironment.DebugMode) {
                if (this is Window) Frame.DrawRectangle(s, Position, Color.Blue);
                else Frame.DrawRectangle(s, Position, Color.Red);
            }
        }

        public virtual void Update(GameTime gameTime)
        {
            InputHelper i = InputHelper.Get;
            if (i.MouseLeftButtonPressed() && Position.Contains(i.MPosPoint))
            {
                if (whenClicked != null)
                    whenClicked.Invoke();
            }
        }

        public Rectangle Position
        {
            get { Rectangle r = Size; r.X = (int)Offset.X; r.Y = (int)Offset.Y; return r; }
            set { Offset.X = value.X; Offset.Y = value.Y; Size.Width = value.Width; Size.Height = value.Height; }
        }
        public virtual void PreferredWidth(int newWidth)
        {
        }
        public GameObject toGameObjectDirtyHack()
        {
            GameObject obj = new GameObject("");
            obj.SetBoundingBox(this.Position);
            return obj;
        }
    }
    public class ImageWindowObject : WindowObject
    {
        public Texture2D image, hoverTex;
        public SpriteEffects mirror = SpriteEffects.None;
        float zoom;
        
        public ImageWindowObject(Texture2D image, float zoom = 1, Texture2D hoverTex = null)
        {
            this.image = image;
            this.hoverTex = hoverTex;
            this.zoom = zoom;
            this.Size = new Rectangle(0, 0, (int)(image.Bounds.Width * zoom), (int)(image.Bounds.Height * zoom));
        }
        public ImageWindowObject(string assetName,float zoom = 1, string hoverTex = "")
        {
            this.zoom = zoom;
            image = GameEnvironment.ResourceManager.getResource<Texture2D>(assetName);
            this.Size = new Rectangle(0, 0, (int)(image.Bounds.Width * zoom), (int)(image.Bounds.Height * zoom));
            if (hoverTex != "") this.hoverTex = GameEnvironment.ResourceManager.getResource<Texture2D>(hoverTex);
        }
        public override void Draw(SpriteBatch s, Point Offset)
        {
            base.Draw(s, Offset);
            s.Draw(image, this.Offset, null, Color.White, 0, Vector2.Zero, zoom, mirror, 0);
            if (this.Position.Contains(InputHelper.Get.MPosPoint) && hoverTex != null)
                s.Draw(hoverTex, Position, Color.White);
        }

        public override void Update(GameTime gameTime)
        {
            base.Update(gameTime);
        }
    }
    public class TextWindowObject : WindowObject
    {
        public SpriteFont font = Settings.textfont;
        public Color color = Color.Black;
        string text;
        public TextWindowObject(string text)
        {
            SetString(text);
        }
        public void SetString(string text)
        {
            if (text == null) text = "";
            this.text = text;
            this.Size = new Rectangle(0, 0, (int)Math.Ceiling(font.MeasureString(text).X), (int)Math.Ceiling(font.MeasureString(text).Y));
        }
        public void SetWidth(int width)
        {
            text = WordWrap.WrapText(font, text, width);
            this.Size = new Rectangle(0, 0, (int)Math.Ceiling(font.MeasureString(text).X), (int)Math.Ceiling(font.MeasureString(text).Y));
        }
        public override void Draw(SpriteBatch s, Point Offset)
        {
            base.Draw(s, Offset);
            s.DrawString(font, text, this.Offset, color);
        }
        public void Draw(SpriteBatch s, Point Offset, Color color)
        {
            base.Draw(s, Offset);
            s.DrawString(font, text, this.Offset, color);
        }

    }
    public class WhiteSpace : WindowObject
    {
        public WhiteSpace(int size)
        {
            this.Size = new Rectangle(0, 0, 1, size);
        }
    }
    public static class WindowObjectConversion
    {
        public static WindowObjectTable makeTable(this WindowObject[,] list,WindowObjectTable.Alignment alignment = WindowObjectTable.Alignment.MidBottom)
        {
            return new WindowObjectTable(list, alignment);
        }
        public static WindowObjectTable makeTable(this WindowObject[][] list, bool vertical = true)
        {
            return new WindowObjectTable(list.makeArray());
        }
        public static WindowObject[,] makeArray(this WindowObject[][] list)
        {
            int l = 1;
            for (int i = 0; i < list.Length; i++)
            {
                if (list[i].Length > l)
                    l = list[i].Length;
            }
            WindowObject[,] result = new WindowObject[list.Length, l];
            for (int i = 0; i < list.Length; i++)
            {
                for (int j = 0; j < list[i].Length; j++)
                    result[i, j] = list[i][j];
            }
            return result;
        }
        public static WindowObjectTable makeTable(this WindowObject[] list, bool vertical = true)
        {
            return new WindowObjectTable(list.makeArray(vertical));
        }
        public static WindowObjectTable SingleObjectTable(this WindowObject obj)
        {
            return new WindowObjectTable(new WindowObject[,] { { obj } });
        }
        public static WindowObject[,] makeArray(this WindowObject[] list, bool vertical = true)
        {
            if (vertical)
            {
                WindowObject[,] table = new WindowObject[list.Length, 1];
                for (int i = 0; i < list.Length; i++) table[i, 0] = list[i];
                return table;
            }
            else
            {
                WindowObject[,] table = new WindowObject[1, list.Length];
                for (int i = 0; i < list.Length; i++) table[0, i] = list[i];
                return table;
            }
        }
    }
}
