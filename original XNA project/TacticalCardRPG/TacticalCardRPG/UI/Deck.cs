using System;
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
using TacticalCardRPG.TurnManagement;
using UI;

namespace TacticalCardRPG
{
    public class Deck
    {
        Point pos;
        int zoom;
        Card[] cards;
        int length = 0;
        public Rectangle Box;
        Player player;
        public int DrawsLeft = 3;

        public Deck(Rectangle position)
        {
            Resize(position);
            cards = new Card[1000];//lot of deck capacity. should be a little more dynamic, but I'm too lazy for that.
        }
        public Deck(Player player)
        {
            this.player = player;
            cards = new Card[1000];
        }
        public void Resize(Rectangle position)
        {
            zoom = position.Height / 64;
            Box = position;

            int y = zoom * 64;//amount of space a card takes up
            y = (position.Height - y) / 2;
            pos = new Point(position.X + y, y + position.Y);
        }
        public void Draw(GameTime gameTime, SpriteBatch s, CardsUI ui)
        {
            Rectangle dest = new Rectangle(pos.X, pos.Y+3*zoom, 64 * zoom, 64 * zoom);
            int cardstoDraw = (int)Math.Min(10, length - 1);
            for (int i = length - cardstoDraw; i < length; i++)
            {
                dest.Y -= zoom * 3;
                if (cards[i] is Environmental)
                    s.Draw(CardsUI.nature, dest, Color.White);
                else if (cards[i] is Settlement)
                    s.Draw(CardsUI.manmade, dest, Color.White);
                else if (cards[i] is Building)
                    s.Draw(CardsUI.building, dest, Color.White);
                else if (cards[i] is Unit)
                    s.Draw(CardsUI.unit, dest, Color.White);
            }
            ui.TopDeckCard = dest;
            if (DrawsLeft > 0)
                Frame.DrawRectangle(s, dest, Color.Yellow * (.7f +.3f*(float)Math.Sin(gameTime.TotalGameTime.TotalSeconds*3)));
        }
        public void AddCard(Card card)
        {
            card.Owner = player;
            cards[length] = card;
            length++;
        }
        public void Shuffle()
        {
            Random rand = new Random();
            for (int i = 0; i < 1000; i++)
                Switch(rand.Next(length), rand.Next(length));
        }
        public void Switch(int card1, int card2)
        {
            Card saved = cards[card1];
            cards[card1] = cards[card2];
            cards[card2] = saved;
        }
        public Card drawCard()
        {
            if (DrawsLeft > 0)
                DrawsLeft--;
            else
                return null;
            if (length > 0)
            {
                length--;
                return cards[length];
            }
            else
                return null;
        }
        public Card[] GetCards()
        {
            return cards;
        }
        public Vector2 Location
        {
            get { return new Vector2(Box.X, Box.Y); }
            set { Resize(new Rectangle((int)value.X, (int)value.Y, Box.Width, Box.Height)); }
        }
    }
}
