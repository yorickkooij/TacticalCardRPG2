using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Input;
using GameManagement;
using Microsoft.Xna.Framework.Graphics;
using TacticalCardRPG.CardManagement;
using TacticalCardRPG.Cards;
using GameManagement.GameObjects;
using UI;

namespace TacticalCardRPG.UI
{
    class CardSetSearch:GameObject
    {
        SearchCardSetWindow cardWindow;
        SearchBar searchBar;
        public CardSet[] cards;
        public CardSet active;

        public CardSetSearch(CardSet[] data, Rectangle pos)
            : base("cardgroupsearch")
        {
            Rectangle bar = pos;
            bar.Height = 64;
            Rectangle cardrect = pos;
            cardrect.Height -= 64;
            cardrect.Y += 64;

            searchBar = new SearchBar(Search,bar.Width,false);

            if (data != null)
            {
                cards = data;
                string[] names = new string[data.Length];
                for (int i = 0; i < data.Length; i++)
                    names[i] = data[i].name;
                cardWindow = new SearchCardSetWindow(names, cardrect);
            }
            else
                cardWindow = new SearchCardSetWindow(new string[0], cardrect);
            cardWindow.parent = this;

        }
        public override void Update(GameTime gameTime)
        {
            searchBar.Update(gameTime);
            cardWindow.Update(gameTime);
        }
        public override void Draw(GameTime gameTime, SpriteBatch s)
        {
            base.Draw(gameTime, s);
            cardWindow.Draw(gameTime, s);
            searchBar.Draw(s,new Point(Position.X,Position.Y));
        }
        public void SetCards(CardSet[] sets)
        {
            cards = sets;
            Search(searchBar.search);
        }
        public void AddSet(CardSet set)
        {
            if (cards != null)
            {
                foreach (CardSet current in cards)
                    if (current.name == set.name)
                        return;
                CardSet[] sets = new CardSet[cards.Length + 1];
                for (int i = 0; i < cards.Length; i++)
                    sets[i] = cards[i];
                sets[cards.Length] = set;
                cards = sets;
                Search(searchBar.search);
            }
            else
            {
                cards = new CardSet[] { set };
                Search(searchBar.search);
            }
        }
        public CardSet[] GetCardSets()
        {
            return cards;
        }
        public void Search(string s)
        {
            int hits = 0;
            foreach (CardSet c in cards)
                if (IsHit(s, c.name))
                    hits++;
            string[] newcards = new string[hits];
            int counter = 0;
            foreach(CardSet c in cards)
                if (IsHit(s, c.name))
                {
                    newcards[counter] = c.name;
                    counter++;
                }
            cardWindow.setStrings(newcards);
        }
        public virtual void OnclickString(string s)
        {
            foreach (CardSet set in cards)
                if (set.name == s)
                    active = set;
        }
        public bool IsHit(string searchstring, string compare)
        {
            char[] search = searchstring.ToCharArray();
            if (search.Length == 0)
                return true;
            char[] comp = compare.ToCharArray();
            int lastfound = 0;
            for (int i = 0; i < comp.Length; i++)
            {
                if (comp[i] == search[lastfound])
                {
                    lastfound++;
                    if (lastfound == search.Length)
                        return true;
                }
                else
                    lastfound = 0;
            }
            return false;
        }
    }

    class SearchCardSetWindow : Window
    {
        public CardSetSearch parent;
        SpriteFont font;
        public WindowTypeBar newsetbar;
        public ButtonWindowObject newsetButton;

        public SearchCardSetWindow(string[] cardsets, Rectangle position)
            : base(Settings.standardWindowSettings,position)
        {
            font = GameEnvironment.ResourceManager.getResource<SpriteFont>("cardfont1");
            newsetbar = new WindowTypeBar();
            newsetButton = new ButtonWindowObject(GameEnvironment.ResourceManager.getResource<Texture2D>("buttons_wood"),Settings.textfont, "New Set");
            setStrings(cardsets);
        }
        public void OnClickString(string s)
        {
            parent.OnclickString(s);
        }
        public void setStrings(string[] cardsets)
        {
            WindowObject[,] objects = new WindowObject[cardsets.Length+1, 2];
            for (int i = 0; i < cardsets.Length; i++)
            {
                objects[i, 0] = new TextWindowObject(cardsets[i]);
                objects[i, 0].whenClicked = () => OnClickString(cardsets[i]);
            }
            objects[cardsets.Length, 0] = newsetbar;
            objects[cardsets.Length, 1] = newsetButton;
            this.SetObjects(objects);
        }
        public override void Update(GameTime gameTime)
        {
            base.Update(gameTime);
            if (newsetButton.pressed)
            {
                parent.AddSet(new CardSet(newsetbar.search, null));
                newsetbar.search = "";
            }
        }
    }
}
