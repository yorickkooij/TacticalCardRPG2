using System;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using GameManagement.GameObjects;
using GameManagement;
using Microsoft.Xna.Framework.Input;

namespace UI
{
    public delegate void OnsearchDelegate(string s);
    public class SearchBar : WindowObject
    {
        public string search = "";
        public string emptyText = "Type here to search";
        SpriteFont font = Settings.textfont;
        bool active = false;
        bool onenter;
        public OnsearchDelegate onSearch = new OnsearchDelegate((string s)=>s="");

        private bool showbar = false;

        public SearchBar(OnsearchDelegate whenSearch,int Width, bool OnlySearchOnenter = true)
        {
            onenter = OnlySearchOnenter;
            if(whenSearch!=null) onSearch = whenSearch;
            this.Size = new Rectangle(0, 0, Width, (int)Math.Ceiling(font.MeasureString(emptyText).Y) + 16);
        }
        public override void Draw(SpriteBatch s, Point Offset)
        {
            base.Draw(s, Offset);
            Frame.DrawFrame(s, Settings.SearchBarBox, Position);
            if (search != "" || active)
            {
                string actualString = WordWrap.WrapText(font, search + (showbar&&active ? "|" : ""), Size.Width - 24);
                s.DrawString(font,actualString , this.Offset + new Vector2(12, 8), Color.Black);
            }
            else
                s.DrawString(font, emptyText, this.Offset + new Vector2(12, 8), Color.Gray);
        }
        public void MakeActive() { active = true; }

        public float nextBackSpace = .3f;

        private void BackSpacePressed()
        {
            char[] chars = search.ToCharArray();
            if (chars.Length == 0)
                return;
            char[] newstring = new char[chars.Length - 1];
            for (int x = 0; x < newstring.Length; x++)
            {
                newstring[x] = chars[x];
            }
            search = new string(newstring);
            if (!onenter&&search!="")
                onSearch(search);
        }
        public override void Update(GameTime gameTime)
        {
            base.Update(gameTime);
            InputHelper i = InputHelper.Get;

            showbar = gameTime.TotalGameTime.TotalSeconds % 1 > .5f;

            if (i.MouseLeftButtonPressed())
            {
                if (Position.Contains(i.MPosPoint))
                    active = true;
                else
                    active = false;
            }
            if (active)
            {
                string newtext = i.TypedText();
                search += newtext;
                if (newtext != "" && search != "" && !onenter)
                    onSearch(search);
                if (i.KeyPressed(Keys.Back))
                {
                    BackSpacePressed();
                }
                if (i.IsKeyDown(Keys.Back))
                {
                    nextBackSpace -= (float)gameTime.ElapsedGameTime.TotalSeconds;
                    if (nextBackSpace < 0)
                    {
                        nextBackSpace = .04f;
                        BackSpacePressed();
                    }
                }
                if (i.KeyReleased(Keys.Back))
                {
                    nextBackSpace = .3f;
                }
                if (i.KeyPressed(Keys.Enter))
                {
                    active = false;
                    onSearch(search);
                    //search = "";
                }
                this.Size.Height = 16 + (int)font.MeasureString(WordWrap.WrapText(font, search, Size.Width - 24)).Y;
            }
        }
    }
    public class NumberSearchBar : SearchBar
    {
        public NumberSearchBar(OnsearchDelegate whenSearch,int Width, bool OnlySearchOnenter = true)
            : base(whenSearch, Width, OnlySearchOnenter)
        {
            emptyText = "Type number here";
        }
        public override void Update(GameTime gameTime)
        {
            base.Update(gameTime);

            char[] chars = search.ToCharArray();
            int newLength = 0;
            foreach (char c in chars)
            {
                if (char.IsDigit(c))
                    newLength++;

            }
            if (newLength == chars.Length) return;
            char[] newstring = new char[newLength];
            int pointer = 0;
            for (int x = 0; x < newLength; x++)
            {
                while(!char.IsDigit(chars[pointer]))
                {
                    pointer++;
                }
                newstring[x] = chars[pointer];
                pointer++;
            }
            search = new string(newstring);
        }
        public int GetNumber()
        {
            if (search == "") return 0;
            return int.Parse(search);
        }
    }
}
