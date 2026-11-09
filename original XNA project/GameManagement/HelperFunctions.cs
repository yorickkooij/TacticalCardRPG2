using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework;

namespace GameManagement
{
    public static class HelperFunctions
    {
        public static Vector2 Vector2(this Point p)
        {
            return new Vector2(p.X, p.Y);
        }
        public static Point Point(this Vector2 v)
        {
            return new Point((int)v.X, (int)v.Y);
        }
    }
}
