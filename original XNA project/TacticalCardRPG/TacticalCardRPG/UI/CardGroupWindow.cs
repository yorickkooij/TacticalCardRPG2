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
    public class CardGroupWindow:Window
    {
        protected int zoom;
        protected bool draggable;

        protected CardInWindow[] cards;

        int RowsOrColumns;

        public CardGroupWindow(Card[] cards, Rectangle position, int RowsOrColumns, bool draggable = true, bool horizontal = true, bool candragcard = true,int zoom = 2)
            :base(Settings.standardWindowSettings,position,horizontal)
        {
            this.RowsOrColumns = RowsOrColumns;
            this.zoom = zoom;

            this.cards = windowCards(cards);
            settings.hasButtons = false;
            settings.draggable = draggable;

            this.draggable = candragcard;
            SetCards(cards);
        }
        protected CardGroupWindow(Rectangle position, int RowsOrColumns, bool draggable = true, bool horizontal = true, bool candragcard = true, int zoom = 2)
            : base(Settings.standardWindowSettings,position,horizontal)
        {
            this.RowsOrColumns = RowsOrColumns;
            this.zoom = zoom;

            settings.hasButtons = false;
            settings.draggable = draggable;

            this.draggable = candragcard;
        }
        public virtual void SetCards(Card[] cards)
        {
            //if (cards == currentcards) return;
            this.cards = windowCards(cards);
            ResetCardDisplay();
        }
        public void Draw(GameTime gameTime, SpriteBatch s, CardsUI ui)
        {
            base.Draw(s);
        }
        public void setDelegates(Action<Card> click, Action<Card> rightclick, OnDrop drop)
        {
            OnClickCard = click;
            OnRightClickCard = rightclick;
            OnDropCard = drop;
            ResetCardDisplay();
        }
        protected Action<Card> OnClickCard, OnRightClickCard;
        public OnDrop OnDropCard;


        CardInWindow[] windowCards(Card[] cards)
        {
            if (cards == null) return null;
            CardInWindow[] result = new CardInWindow[cards.Length];
            for (int i = 0; i < cards.Length; i++)
            {
                result[i] = new CardInWindow(cards[i], zoom, draggable);
            }
            return result;
        }
        public static WindowObject[,] listToGrid(WindowObject[] input ,int width,bool horizontal = false)
        {
            if (input == null) return new WindowObject[0,0];
            WindowObject[,] w;
            if (horizontal)
            {
                w = new WindowObject[width,(int)Math.Ceiling((float)input.Length/width)];
                for (int i = 0; i < input.Length; i++)
                {
                    w[i % width, i / width] = input[i];
                }
            }
            else
            {
                w = new WindowObject[(int)Math.Ceiling((float)input.Length / width),width];
                for (int i = 0; i < input.Length; i++)
                {
                    w[i / width, i % width] = input[i];
                }
            }
            return w;
        }
        public Card Active()
        {
            foreach (CardInWindow w in cards)
                if (w.dragging)
                    return w.Card;
            if (!PositionBox.Contains(InputHelper.Get.MPosPoint)) return null;

            foreach (CardInWindow w in cards)
                if (w.hover)
                    return w.Card;
            return null;
        }
        public virtual int Count
        {
            get
            {
                if (cards == null) return 0;
                return cards.Length;
            }
        }
        public override void Update(GameTime gameTime)
        {
            base.Update(gameTime);
            if(!this.InnerContains(InputHelper.Get.MPosPoint)&&cards!=null)
            foreach (CardInWindow c in this.cards)
            {
                c.hover = false;
            }
        }
        public virtual void AddACard(Card c)
        {
            if (c == null) return;
            if (cards == null)
            {
                cards = new CardInWindow[] { new CardInWindow(c,zoom,draggable) };
                ResetCardDisplay();
                return;
            }
            bool contains = false;
            foreach (CardInWindow card in cards)
                if (card.Card == c)
                    contains = true;
            if (contains) return;

            CardInWindow[] newcards = new CardInWindow[cards.Length + 1];
            for (int i = 0; i < cards.Length; i++)
            {
               newcards[i] = cards[i];
            }
            newcards[cards.Length] = new CardInWindow(c, zoom, draggable);
            cards = newcards;
            ResetCardDisplay();
        }
        public virtual void RemoveACard(Card c)
        {
            if (cards == null) return;
            bool contains = false;
            foreach (CardInWindow card in cards)
                if (card.Card == c)
                    contains = true;
            if (!contains) return;

            CardInWindow[] newcards = new CardInWindow[cards.Length - 1];
            int next = 0;
            for (int i = 0; i < cards.Length; i++)
            {
                if (cards[i].Card != c)
                { newcards[next] = cards[i]; next++; }
            }
            cards = newcards;
            ResetCardDisplay();
        }

        public Card[] GetCards()
        {
            List<Card> currentCards = new List<Card>();
            foreach (CardInWindow card in cards)
                if (card.Card != null)
                    currentCards.Add(card.Card);
            return currentCards.ToArray();
        }
        protected virtual void ResetCardDisplay()
        {
            if (cards == null) { SetObjects(new WindowObject[0, 0]); return; }
            for (int i = 0; i < cards.Length; i++)
            {
                cards[i].SetDelegates(OnClickCard, OnRightClickCard, OnDropCard);
            }
            WindowObjectTable t = new WindowObjectTable(listToGrid(this.cards, RowsOrColumns, horizontal));
            SetObjects(new WindowObject[,] { { t } });
            ResetSliderSize();
        }
        public void SetCardDragDropAbility(bool value)
        {
            draggable = value;
            foreach (CardInWindow c in cards)
            {
                c.candrag = value;
            }
        }
    }
    public class CardInWindow:WindowObject
    {
        public bool dragging;
        public bool hover, showhover = true;
        protected Point dragoffset;
        public bool candrag;
        protected Action<Card> whencardclicked, whenrightclicked;
        protected OnDrop whendropped;
        private Card card;
        public virtual Card Card { get { return card; } }

        protected Texture2D hovertex = GameEnvironment.ResourceManager.getResource<Texture2D>("hover"),
            emptyspot = GameEnvironment.ResourceManager.getResource<Texture2D>("emptyspot");
        protected float zoom=1;
        public float extrazoom = 0;
        public float rotation = 0;

        public CardInWindow(Card c, int zoom = 2, bool draggable = true)
        {
            candrag = draggable;
            card = c;
            this.zoom = zoom;
            this.Size = new Rectangle(0, 0, 64 * zoom, 64 * zoom);
        }
        public override void Draw(SpriteBatch s, Point Offset)
        {
            base.Draw(s, Offset);
            Position = new Rectangle(Offset.X, Offset.Y, (int)(zoom * 64), (int)(zoom * 64));
            float finalzoom = zoom + extrazoom;
            Vector2 extraOffset = -extrazoom * new Vector2(32, 32);

            if (dragging||card==null)
                s.Draw(emptyspot, new Vector2(Offset.X, Offset.Y), null, Color.White, 0, Vector2.Zero, zoom, SpriteEffects.None, 0);
            if (card != null && !dragging)
                card.Draw(s, this.Offset+extraOffset, finalzoom, rotation);
            if (hover&&whencardclicked!=null)
                s.Draw(hovertex, new Vector2(Offset.X, Offset.Y), null, Color.White, 0, Vector2.Zero, zoom, SpriteEffects.None, 0);
            if (dragging)
                if(card!=null)
                    GameEnvironment.delayedDrawcalls.Add((SpriteBatch batch)=>card.Draw(batch, InputHelper.Get.MPos - new Vector2(dragoffset.X,dragoffset.Y), finalzoom, rotation));
        }
        public override void Update(GameTime gameTime)
        {
            base.Update(gameTime);
            InputHelper i = InputHelper.Get;
            if (i.MouseRightButtonPressed())
                if (Position.Contains(i.MPosPoint) && hover)
                {
                    if (GameState.Current.tip == null)
                    {
                        bool costs = false;
                        if (Card is Equipable) costs = (Card as Equipable).PlacedOn == null;
                        if (Card != null)Card.ToolTip(Position, costs);
                    }
                    else
                        GameState.Current.tip.deleteTip = true;
                }
            if (candrag)
            {
                if (i.MouseLeftButtonPressed())
                    if(Position.Contains(i.MPosPoint)&&hover)
                {
                    dragging = true;
                    dragoffset = new Point(i.MPosPoint.X - Position.X, i.MPosPoint.Y - Position.Y);
                }
                if (i.MouseLeftButtonReleased() && dragging)
                {
                    dragging = false;
                    if (i.MPosPoint.X - Position.X == dragoffset.X && i.MPosPoint.Y - Position.Y == dragoffset.Y)//no movement between press and release
                    {
                        if (whencardclicked != null)
                            whencardclicked(Card);
                    }
                    else
                    {
                        if (whendropped != null)
                            whendropped(Card, i.MPosPoint);
                    }
                }
            }
            else if (i.MouseLeftButtonPressed() && Position.Contains(i.MPosPoint))
            {
                if (whencardclicked != null) whencardclicked(Card);
                hover = true;
                return;
            }
            hover = false;
            if (i.MouseRightButtonPressed() && Position.Contains(i.MPosPoint))
            {
                if (whenrightclicked != null) whenrightclicked(Card);
                hover = true;
                return;
            }
            if (!dragging && Position.Contains(i.MPosPoint))
                hover = true;
        }
        public void SetDelegates(Action<Card> click, Action<Card> rclick, OnDrop drop)
        {
            whencardclicked = click;
            whenrightclicked = rclick;
            whendropped = drop;
        }
    }
    public delegate void OnDrop(Card c, Point p);
}
