using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework;

namespace GameManagement
{
    public class WordWrap
    {
        public static string WrapText(SpriteFont spriteFont, string text, float maxLineWidth)
        {
            string[] alineas = text.Split('\n');
            StringBuilder sb = new StringBuilder();

            foreach (string alinea in alineas)
            {
                string[] words = alinea.Split();
                float lineWidth = 0f;

                float spaceWidth = spriteFont.MeasureString(" ").X;

                foreach (string word in words)
                {
                    Vector2 size = spriteFont.MeasureString(word);

                    if (lineWidth + size.X < maxLineWidth)
                    {
                        sb.Append(word + " ");
                        lineWidth += size.X + spaceWidth;
                    }
                    else
                    {
                        sb.Append("\n" + word + " ");
                        lineWidth = size.X + spaceWidth;
                    }
                }
                if (alinea != alineas[alineas.Length - 1])
                    sb.Append("\n");

            }

            return sb.ToString();
        }
    }
}
