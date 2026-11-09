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
    interface SearchBarImplementer
    {
        void Search(string s);
    }
    class CardGroupSearch:GameObject,  SearchBarImplementer
    {
        SearchCardWindow cardWindow;
        SearchBar searchBar;
        Card[] cards;
        public Rectangle Position;

        public CardGroupSearch(CardData[] data, Rectangle pos)
            : base("cardgroupsearch")
        {
            Position = pos;
            Rectangle bar = pos;
            bar.Height = 64;
            Rectangle cardrect = pos;
            cardrect.Height -= 64;
            cardrect.Y += 64;

            searchBar = new SearchBar(Search, bar.Width, false);
            if (data != null)
            {
                cards = new Card[data.Length-1];
                for (int i = 0; i < data.Length-1; i++)
                {
                    cards[i] = data[i].MakeCard(PlayingMode.cardField);
                }
                cardWindow = new SearchCardWindow(cards, cardrect, 4, false, false);
            }
            else
                cardWindow = new SearchCardWindow(null, cardrect, 4, false, false);
            cardWindow.parent = this;

        }
        public void Resize(Rectangle pos)
        {
            Position = pos;
            Rectangle bar = pos;
            bar.Height = 64;
            Rectangle cardrect = pos;
            cardrect.Height -= 64;
            cardrect.Y += 64;

            searchBar.Size = bar;
            cardWindow.Resize(cardrect);
        }
        public override void Update(GameTime gameTime)
        {
            searchBar.Update(gameTime);
            cardWindow.HandleInput();
        }
        public override void Draw(GameTime gameTime, SpriteBatch s)
        {
            base.Draw(gameTime, s);
            cardWindow.Draw(gameTime, s,null);
            searchBar.Draw(s,new Point(Position.X,Position.Y));
        }
        public void Search(string s)
        {
            if (cards == null)
                return;
            int hits = 0;
            foreach (Card c in cards)
                if (IsHit(s, c.Name))
                    hits++;
            Card[] newcards = new Card[hits];
            int counter = 0;
            foreach(Card c in cards)
                if (IsHit(s, c.Name))
                {
                    newcards[counter] = c;
                    counter++;
                }
            cardWindow.cards = newcards;
        }
        public virtual void OnclickCard(Card c)
        {
        }
        public virtual void OnrightclickCard(Card c)
        {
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
        public void SetCards(CardData[] data)
        {
            if (data != null)
            {
                cards = new Card[data.Length];
                for (int i = 0; i < data.Length; i++)
                {
                    cards[i] = data[i].MakeCard(PlayingMode.cardField);
                }
                cardWindow.cards = cards;
            }
            else
                cardWindow.cards = cards;
            Search(searchBar.search);
        }
    }
    class SearchCardWindow:CardGroupWindow
    {
        public CardGroupSearch parent;
        public SearchCardWindow(Card[] cards, Rectangle position, int RowsOrColumns, bool candrag = true, bool horizontal = true)
            : base(cards, position, RowsOrColumns, candrag, horizontal)
        {
        }
        public override void OnClickCard(Card c)
        {
            parent.OnclickCard(c);
        }
        public override void OnRightClickCard(Card c)
        {
            parent.OnrightclickCard(c);
        }
    }
}
