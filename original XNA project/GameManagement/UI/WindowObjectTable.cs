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
    public class WindowObjectTable:WindowObject
    {
        WindowObject[,] objects = new WindowObject[0,0];
        int[] rowsizes, columnsizes;
        public WindowObjectTable(WindowObject[,] objects, Alignment alignment = Alignment.MidBottom)
        {
            this.alignment = alignment;
            SetObjects(objects);
        }
        public WindowObjectTable()
        {
        }
        public override void Draw(SpriteBatch s, Point Offset)
        {
            for(int i = 0;i<objects.GetLength(0);i++)
                for (int j = 0; j < objects.GetLength(1); j++)
                {
                    if (objects[i, j] != null)
                        objects[i, j].Draw(s, GetOffset(Offset, i, j));
                }
        }
        public override void Update(GameTime gameTime)
        {
            foreach (WindowObject obj in objects)
                if(obj!=null)
                    obj.Update(gameTime);
        }
        public Alignment alignment = Alignment.MidBottom;
        public enum Alignment : int{
            LeftTop = 0,
            LeftCenter = 3,
            LeftBottom = 6,
            MidTop = 1,
            MidCenter = 4,
            MidBottom = 7,
            RightTop = 2,
            RightCenter = 5,
            RightBottom = 8
        }
        Point GetOffset(Point Offset, int row, int column)
        {
            int x = Offset.X;
            int y = Offset.Y;

            float horizontalAlignment = ((int)alignment % 3) *.5f;
            float verticalAlignment = ((int)alignment / 3) * .5f;

            int width = (int)((columnsizes[column] - objects[row, column].Size.Width) * horizontalAlignment);
            int heigth = (int)((rowsizes[row] - objects[row, column].Size.Height) * verticalAlignment);
            
            for (int i = 0; i < column; i++)
                x += columnsizes[i];
            for (int i = 0; i < row; i++)
                y += rowsizes[i];

            return new Point(x+width, y+heigth);
        }

        public void SetObjects(WindowObject[,] objects)
        {
            this.objects = objects;

            columnsizes = new int[objects.GetLength(1)];
            rowsizes = new int[objects.GetLength(0)];

            for (int i = 0; i < objects.GetLength(1); i++)
                columnsizes[i] = ColumnWidth(i);
            for (int i = 0; i < objects.GetLength(0); i++)
                rowsizes[i] = RowHeigth(i);

            Size = new Rectangle(0, 0, columnsizes.Sum(), rowsizes.Sum());

        }
        public WindowObject[,] Objects { get { return objects; } }

        public int RowHeigth(int row)
        {
            int max = 0;
            for (int i = 0; i < objects.GetLength(1); i++)
                if (objects[row,i] != null)
                    if (objects[row,i].Size.Height > max)
                        max = objects[row, i].Size.Height;
            return max + 4;    
        }
        public int ColumnWidth(int column)
        {
            int max = 0;
            for (int i = 0; i < objects.GetLength(0); i++)
                if (objects[i, column] != null)
                    if (objects[i, column].Size.Width > max)
                        max = objects[i, column].Size.Width;
            return max + 4;    
        }
    }
}
