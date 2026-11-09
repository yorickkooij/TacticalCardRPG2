using System;
using System.Collections.Generic;
using Microsoft.Xna.Framework;
using GameManagement.GameObjects;
using GameManagement;
using TacticalCardRPG.Cards;
using TacticalCardRPG.TurnManagement;
using CardBluePrints;

namespace TacticalCardRPG
{
    public class Field : GameObject
    {
        public Card[,] cardField;
        public int xSize, ySize;
        public Action<List<CardBonus>> BonusAnimation;
        public Action<Card> DropAnimation;

        public Field(int x, int y)
            :base("cardfield")
        {
            cardField = new Card[x, y];
            xSize = x;
            ySize = y;
        }

        bool FirstCardPlaced(Player p)
        {
            foreach (Card c in cardField)
                if(c!=null) if (c.Owner == p) return true;
            return false;
        }
        public void RecheckBonuses()
        {
            List<CardBonus> result = new List<CardBonus>();
            for(int i = 0;i<xSize;i++)
                for (int j = 0; j < ySize; j++)
                {
                    if (cardField[i,j]!=null)
                        result.AddRange(cardField[i, j].RecheckBonuses());
                }
            if(BonusAnimation!=null)BonusAnimation(result);
        }
        public bool CanDropCard(Card c, Point location)
        {
            if (c.Owner != PlayingMode.ActivePlayer)
                return false;
            Card place = GetCard(location);
            if (!c.canPay()) return false;
            if (place == null)
            {
                if (c is FieldCard)
                    if (hasNeighbours(location.X, location.Y, c.Owner) || !FirstCardPlaced(c.Owner))
                        return true;
            }
            else if (place is FieldCard)
            {
                if ((place as FieldCard).CanAddCard(c))
                    return true;
            }
            return false;
        }
        public bool ForceDrop(Card c, Point location)
        {
            Card place = GetCard(location);
            if (place == null)
            {
                if (c is FieldCard)
                {
                    cardField[location.X, location.Y] = c;
                    c.Pay();
                    OnChange();
                    if (DropAnimation != null) DropAnimation(c);
                    return true;
                }
            }
            else
                if (place is FieldCard)
                {
                    if ((place as FieldCard).Addcard(c))
                    {
                        c.Pay();
                        OnChange();
                        if (DropAnimation != null) DropAnimation(c);
                        return true;
                    }
                }
            return false;
        }
        public bool DropCard(Card c, Point location)
        {
            if (!CanDropCard(c,location))
                return false;
            return ForceDrop(c, location);
        }

        public void ChangeInto(Card onField, Card into)
        {
            for (int x = 0; x < xSize; x++)
                for (int y = 0; y < ySize; y++)
                {
                    if (cardField[x, y] == onField)
                        cardField[x, y] = into;
                }
        }

        public Point? GridPlaceOfCard(Card c)
        {
            if (c is Equipable)
                c = (c as Equipable).PlacedOn;
            if (c == null) return null;

            for (int i = 0; i < xSize; i++)
                for (int j = 0; j < ySize; j++)
                    if (cardField[i, j] == c)
                        return new Point(i, j);
            return null;
        }

        public Card[] CardsNeighbours(Card c, bool onlyAllied = false)
        {
            Point? loc = GridPlaceOfCard(c);
            if (loc == null) return null;
            int x = loc.Value.X; int y = loc.Value.Y;

            Card[]result = new Card[4];

            if (x > 0)
                result[0] = cardField[x - 1, y];
            if (y > 0)
                result[1] = cardField[x, y - 1];
            if (x < xSize - 1)
                result[2] = cardField[x + 1, y];
            if (y < ySize - 1)
                result[3] = cardField[x, y + 1];
            if (onlyAllied) for (int i = 0; i < 4; i++)
                if (result[i] != null) if (result[i].Owner != c.Owner) result[i] = null;

            return result;
        }
        public Card GetCard(Point p)
        {
            if (p.X > -1 && p.X < cardField.GetLength(0) && p.Y > -1 && p.Y < cardField.GetLength(1))
                return cardField[p.X,p.Y];
            return null;
        }
        public bool hasNeighbours(int x, int y, Player p = null)
        {
            if (x > 0)
                if (cardField[x - 1, y] != null)
                    if (cardField[x - 1, y].Owner == p || p == null)
                        return true;
            if (y > 0)
                if (cardField[x, y - 1] != null)
                    if (cardField[x, y - 1].Owner == p || p == null)
                        return true;
            if (x < xSize - 1)
                if (cardField[x + 1, y] != null)
                    if (cardField[x + 1, y].Owner == p || p == null)
                        return true;
            if (y < ySize - 1)
                if (cardField[x, y + 1] != null)
                    if (cardField[x, y + 1].Owner == p || p == null)
                        return true;
            return false;
        }

        public Card[] CardsInRange(Point middle, int range)
        {
            int amount = 1;
            for (int i = 1; i <= range; i++)
                amount += 4 * i;
            Card[] result = new Card[amount];
            int counter = 0;

            for(int x = 0;x<xSize;x++)
                for (int y = 0; y < ySize; y++)
                {
                    if (Math.Abs(x-middle.X) + Math.Abs(y-middle.Y) <= range)
                    {
                            result[counter] = cardField[x, y];
                            counter++;
                    }
                }

            return result;
        }
        public Card[] CardsInRange(Card c, int range)
        {
            Point? p = GridPlaceOfCard(c);
            if (p == null) return new Card[] { c };
            return CardsInRange(p.Value, range);
        }

        public AStar PathFind(Point from, Point to, Player playerSearching)
        {
            AStar s = new AStar(travelCosts(playerSearching), from, to);
            if(s.firstnode!=null)//result was found
                return s;
            return null;
        }
        public float Pathcost(Card from, Card to)
        {
            AStar a = PathFind(GridPlaceOfCard(from).Value, GridPlaceOfCard(to).Value, from.Owner);
            if (a != null) return a.pathCost;
            else return -1;
        }
        float[,] travelCosts(Player playerSearching)
        {
            float[,] result = new float[xSize, ySize];
            for(int x = 0;x<xSize;x++)
                for (int y = 0; y < ySize; y++)
                {
                    if (cardField[x, y] != null)
                    {
                        if (cardField[x, y].Owner != playerSearching)
                            result[x, y] = -1;
                        else result[x, y] = (cardField[x, y] as FieldCard).Travelcost;
                    }
                    else
                        result[x, y] = -1;
                }
            return result;
        }

        bool FieldContains(Point p)
        {
            if (p.X < 0 || p.Y < 0 || p.X >= xSize || p.Y >= ySize) return false;
            return true;
        }

        public void OnChange()
        {
            RecheckBonuses();
            PlayingMode.cardUI.fieldRep.highLights.Update();
        }
        public Point[] possibleMoves()
        {
            return possibleMoves(PlayingMode.ActivePlayer);
        }
        public Point[] possibleMoves(Player p)
        {
            List<Point> list = new List<Point>();
            for (int i = 0; i < xSize; i++)
                for (int j = 0; j < ySize; j++)
                {
                    if (cardField[i, j] == null && hasNeighbours(i, j, p))
                        list.Add(new Point(i, j));
                }
            return list.ToArray();
        }
        public Point[] fieldCards()
        {
            return fieldCards(PlayingMode.ActivePlayer);
        }
        public Point[] fieldCards(Player p)
        {
            List<Point> list = new List<Point>();
            for (int i = 0; i < xSize; i++)
                for (int j = 0; j < ySize; j++)
                {
                    if (cardField[i, j] != null && cardField[i, j].Owner == p)
                        list.Add(new Point(i, j));
                }
            return list.ToArray();
        }
    }
}
