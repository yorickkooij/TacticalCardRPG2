using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using TacticalCardRPG.Cards;
using Microsoft.Xna.Framework;
using TacticalCardRPG.UI;
using GameManagement;
using TacticalCardRPG.TurnManagement;

namespace TacticalCardRPG.AI
{
    public class CardPlaceAI : ICardPlaceAI
    {
        public PlaceMove[] getMoves(Field field, Card[] hand, Player myPlayer)
        {
            if (hand == null) return new PlaceMove[0];
            List<PlaceMove> moves = new List<PlaceMove>();
            Point[] emptySpots = field.possibleMoves(myPlayer);
            Point[] AiCards = field.fieldCards(myPlayer);
            foreach (Point p in emptySpots)
                foreach (Card f in hand)
                {
                    if (f is FieldCard)
                        if (field.CanDropCard(f, p))
                            moves.Add(new PlaceMove(f, p, 0));
                }
            foreach (Point p in AiCards)
                foreach (Card e in hand)
                {
                    if (e is Equipable)
                        if (field.CanDropCard(e, p))
                            moves.Add(new PlaceMove(e, p, 0));
                }
            return moves.ToArray();
        }

        public int EvaluateMove(Card c, Point location, Field field)
        {
            throw new NotImplementedException();
        }
    }
    public struct PlaceMove
    {
        public Card card;
        public Point location;
        public int score;

        public PlaceMove(Card card, Point location, int score)
        {
            this.card = card;
            this.location = location;
            this.score = score;
        }
        public void Execute(Field f)
        {
            if (f.DropCard(card, location))
                card.Owner.Hand.RemoveACard(card);
        }
    }
}
