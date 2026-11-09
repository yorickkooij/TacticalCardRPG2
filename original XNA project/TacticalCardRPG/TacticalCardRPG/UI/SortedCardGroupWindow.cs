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
using TacticalCardRPG.Cards;
using UI;

namespace TacticalCardRPG
{
    public class SortedCardGroupWindow:CardGroupWindow
    {
        public SortedCardGroupWindow(Card[] cards, Rectangle position, int RowsOrColumns, bool draggable = true, bool horizontal = true, bool candragcard = true,int zoom = 2)
            :base(position,RowsOrColumns,draggable,horizontal,candragcard,zoom)
        {
            SetCards(cards);
        }
        private Card[] currentcards;

        public override void SetCards(Card[] cards)
        {
            if (cards == null) return;
            List<Card[]> cardsets = new List<Card[]>();
            List<Card> cardlist = cards.ToList<Card>();
            {
                while (cardlist.Count > 0)
                {
                    Card c1 = cardlist[0];
                    List<Card> set = new List<Card>();
                    foreach (Card c in cardlist)
                    {
                        if (c.Name == c1.Name) set.Add(c);
                    }
                    foreach (Card c in set)
                        cardlist.Remove(c);
                    cardsets.Add(set.ToArray());
                }
            }
            this.cards = windowCards(cardsets.ToArray());
            ResetCardDisplay();
            currentcards = cards;
        }

        SortedCardInWindow[] windowCards(Card[][] cards)
        {
            if (cards == null) return null;
            
            SortedCardInWindow[] result = new SortedCardInWindow[cards.Length];
            for (int i = 0; i < cards.Length; i++)
            {
                result[i] = new SortedCardInWindow(cards[i], zoom, draggable);
            }
            Array.Sort(result);
            return result;
        }
        public override void AddACard(Card c)
        {
            if (c == null) return;
            if (cards == null)
            {
                cards = new SortedCardInWindow[] { new SortedCardInWindow(new Card[] { c }, zoom, draggable) };
                ResetCardDisplay();
                return;
            }
            foreach (SortedCardInWindow card in cards)
            {
                if (card.AddCard(c)) return;
            }

            SortedCardInWindow[] newcards = new SortedCardInWindow[cards.Length + 1];
            for (int i = 0; i < cards.Length; i++)
            {
                newcards[i] = (cards[i] as SortedCardInWindow);
            }
            newcards[cards.Length] = new SortedCardInWindow(new Card[] { c }, zoom, draggable);
            cards = newcards;
            Array.Sort(cards);
            ResetCardDisplay();
        }
        public override void RemoveACard(Card c)
        {
            if (cards == null) return;
            foreach (SortedCardInWindow card in cards)
                card.RemoveCard(c);
            List<CardInWindow> l = cards.ToList<CardInWindow>();
            foreach (SortedCardInWindow w in cards)
                if (w.Card == null) l.Remove(w);
            cards = l.ToArray();
            Array.Sort(cards);
            ResetCardDisplay();
        }
        public override int Count
        {
            get
            {
                if (cards == null) return 0;
                int c = 0;
                foreach (SortedCardInWindow x in cards)
                    c += x.Cards.Length;
                return c;
            }
        }
    }

    public class SortedCardInWindow:CardInWindow, IComparable
    {
        public Card[] Cards;
        SpriteFont f = Settings.textfont;

        public override Card Card { get { if (Cards != null) return Cards[0]; else return null; } }
        public Card Card2
        {
            get
            {
                if (Cards != null) if (Cards.Length > 1) return Cards[1];
                return null;
            }
        }

        public SortedCardInWindow(Card[] c, int zoom = 2, bool draggable = true)
            :base(c[0], zoom, draggable)
        {
            this.Size = new Rectangle(0, 0, 64 * zoom, 64 * zoom);
            Cards = c;
        }
        public override void Draw(SpriteBatch s, Point Offset)
        {
            base.Draw(s, Offset);
            Position = new Rectangle(Offset.X, Offset.Y, (int)(zoom * 64), (int)(zoom * 64));
            float finalzoom = zoom + extrazoom;
            Vector2 extraOffset = -extrazoom * new Vector2(32, 32);

            if (dragging||Card==null)
                if(Card2 == null)
                    s.Draw(emptyspot, new Vector2(Offset.X, Offset.Y), null, Color.White, 0, Vector2.Zero, zoom, SpriteEffects.None, 0);
            if (Card != null && !dragging)
                Card.Draw(s, this.Offset+extraOffset, finalzoom, rotation);
            if (dragging)
            {
                if (Card != null)
                    GameEnvironment.delayedDrawcalls.Add((SpriteBatch batch) => Card.Draw(batch, InputHelper.Get.MPos - new Vector2(dragoffset.X, dragoffset.Y), finalzoom, rotation));
                if (Card2 != null)
                    Card2.Draw(s, this.Offset + extraOffset, finalzoom, rotation);
            }
            if (Cards.Length > 1)
                s.DrawString(f, "x" + (Cards.Length-(dragging?1:0)), this.Offset + extraOffset +
                    new Vector2(finalzoom*56-f.MeasureString("x" + (Cards.Length-(dragging?1:0))).X, finalzoom*7)
                    , Color.Red);
            if (hover&&whencardclicked!=null)
                s.Draw(hovertex, new Vector2(Offset.X, Offset.Y), null, Color.White, 0, Vector2.Zero, zoom, SpriteEffects.None, 0);
        }
        public void RemoveCard(Card c)
        {
            List<Card> l = Cards.ToList<Card>();
            l.Remove(c);
            Cards = l.ToArray();
            if (Cards.Length == 0) Cards = null;
        }
        public bool AddCard(Card c)
        {
            if (Card == null) return false;
            if (c.Name != Card.Name) return false;
            if (Contains(c)) return true;
            List<Card> l = Cards.ToList<Card>(); l.Reverse(); l.Add(c); l.Reverse();
            Cards = l.ToArray();
            return true;
        }
        public bool Contains(Card c)
        {
            return Cards.Contains<Card>(c);
        }

        public int CompareTo(object obj)
        {
            SortedCardInWindow s = obj as SortedCardInWindow;
            if (this.Card == null)
                if (s.Card == null)
                    return 0;
                else return -1;
            if (s.Card == null) return 1;
            if (s.Card.Rank > Card.Rank) return -1;
            if (s.Card.Rank < Card.Rank) return 1;
            return -s.Card.Name.CompareTo(Card.Name);
        }
    }
}
